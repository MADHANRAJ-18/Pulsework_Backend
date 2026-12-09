import { jest } from '@jest/globals';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = 'test-jwt-secret-key';
process.env.NODE_ENV = 'test';

const mockUser = {
  findOne: jest.fn(),
  findById: jest.fn(),
  countDocuments: jest.fn(),
  create: jest.fn(),
};

const mockTask = {
  find: jest.fn(),
};

jest.unstable_mockModule('../src/models/User.js', () => ({
  default: mockUser,
}));

jest.unstable_mockModule('../src/models/Task.js', () => ({
  default: mockTask,
}));

const { default: app } = await import('../src/app.js');

function makePopulateChain(result) {
  return {
    populate: jest.fn().mockReturnValue({
      populate: jest.fn().mockReturnValue({
        sort: jest.fn().mockResolvedValue(result),
      }),
    }),
  };
}

describe('PulseWorks AI API Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ==========================================
  // 1. Register API Tests
  // ==========================================
  describe('POST /api/auth/register', () => {
    it('registers a new user with valid details and sets HttpOnly cookie', async () => {
      mockUser.findOne.mockResolvedValue(null);
      mockUser.countDocuments.mockResolvedValue(0);
      mockUser.create.mockResolvedValue({
        _id: 'user-1',
        name: 'Alice Admin',
        email: 'alice@pulseworks.ai',
        role: 'Admin',
        isActive: true,
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Admin',
        email: 'alice@pulseworks.ai',
        password: 'password123',
      });

      expect(res.status).toBe(201);
      expect(res.body.user).toMatchObject({
        _id: 'user-1',
        name: 'Alice Admin',
        email: 'alice@pulseworks.ai',
        role: 'Admin',
      });
      expect(res.headers['set-cookie']).toBeDefined();
      expect(res.headers['set-cookie'][0]).toContain('token=');
      expect(res.headers['set-cookie'][0]).toContain('HttpOnly');
    });

    it('rejects registration with invalid email or short password (400)', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'A',
        email: 'not-an-email',
        password: '123',
      });

      expect(res.status).toBe(400);
      expect(res.body.message).toBeDefined();
    });

    it('rejects duplicate email registration (409)', async () => {
      mockUser.findOne.mockResolvedValue({ _id: 'existing-1', email: 'alice@pulseworks.ai' });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Admin',
        email: 'alice@pulseworks.ai',
        password: 'password123',
      });

      expect(res.status).toBe(409);
      expect(res.body.message).toBe('Email already registered');
    });
  });

  // ==========================================
  // 2. Login API Tests
  // ==========================================
  describe('POST /api/auth/login', () => {
    it('logs in a valid user and sets HttpOnly cookie', async () => {
      const passwordHash = await bcrypt.hash('password123', 10);
      mockUser.findOne.mockReturnValue({
        select: jest.fn().mockResolvedValue({
          _id: 'user-1',
          name: 'Alice Admin',
          email: 'alice@pulseworks.ai',
          password: passwordHash,
          role: 'Admin',
          isActive: true,
        }),
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'alice@pulseworks.ai',
        password: 'password123',
      });

      expect(res.status).toBe(200);
      expect(res.body.user.email).toBe('alice@pulseworks.ai');
      expect(res.headers['set-cookie']).toBeDefined();
      expect(res.headers['set-cookie'][0]).toContain('token=');
    });

    it('rejects login with wrong password (401)', async () => {
      const passwordHash = await bcrypt.hash('correct-password', 10);
      mockUser.findOne.mockReturnValue({
        select: jest.fn().mockResolvedValue({
          _id: 'user-1',
          email: 'alice@pulseworks.ai',
          password: passwordHash,
          role: 'Admin',
          isActive: true,
        }),
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'alice@pulseworks.ai',
        password: 'wrong-password',
      });

      expect(res.status).toBe(401);
      expect(res.body.message).toBe('Invalid email or password');
    });

    it('rejects login with invalid payload format (400)', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'bad-email',
        password: '12',
      });

      expect(res.status).toBe(400);
    });
  });

  // ==========================================
  // 3. Dashboard API Tests
  // ==========================================
  describe('GET /api/dashboard', () => {
    it('returns task counts and recent tasks for authenticated Admin', async () => {
      const token = jwt.sign({ id: 'admin-1' }, process.env.JWT_SECRET);
      mockUser.findById.mockResolvedValue({
        _id: 'admin-1',
        name: 'Alice Admin',
        role: 'Admin',
        isActive: true,
      });

      const sampleTasks = [
        { _id: 't1', title: 'Setup DB', status: 'Completed', priority: 'High' },
        { _id: 't2', title: 'Build UI', status: 'In Progress', priority: 'Medium' },
        { _id: 't3', title: 'Write Docs', status: 'Pending', priority: 'Low' },
      ];
      mockTask.find.mockReturnValue(makePopulateChain(sampleTasks));

      const res = await request(app)
        .get('/api/dashboard')
        .set('Cookie', [`token=${token}`]);

      expect(res.status).toBe(200);
      expect(res.body.stats).toEqual({
        total: 3,
        pending: 1,
        inProgress: 1,
        completed: 1,
      });
      expect(res.body.recentTasks).toHaveLength(3);
    });

    it('rejects unauthenticated request to dashboard (401)', async () => {
      const res = await request(app).get('/api/dashboard');

      expect(res.status).toBe(401);
      expect(res.body.message).toBe('Authentication required');
    });

    it('rejects invalid JWT cookie on dashboard (401)', async () => {
      const res = await request(app)
        .get('/api/dashboard')
        .set('Cookie', ['token=invalid.jwt.token']);

      expect(res.status).toBe(401);
      expect(res.body.message).toBe('Invalid or expired token');
    });
  });

  // ==========================================
  // 4. Analytics API Tests
  // ==========================================
  describe('GET /api/analytics', () => {
    it('returns status/priority breakdown and totalUsers for Admin', async () => {
      const token = jwt.sign({ id: 'admin-1' }, process.env.JWT_SECRET);
      mockUser.findById.mockResolvedValue({
        _id: 'admin-1',
        role: 'Admin',
        isActive: true,
      });
      mockUser.countDocuments.mockResolvedValue(4);
      mockTask.find.mockResolvedValue([
        { status: 'Completed', priority: 'High' },
        { status: 'Completed', priority: 'Medium' },
        { status: 'In Progress', priority: 'High' },
        { status: 'Pending', priority: 'Low' },
      ]);

      const res = await request(app)
        .get('/api/analytics')
        .set('Cookie', [`token=${token}`]);

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        total: 4,
        completionRate: 50,
        byStatus: { Pending: 1, 'In Progress': 1, Completed: 2 },
        byPriority: { Low: 1, Medium: 1, High: 2 },
        totalUsers: 4,
      });
    });

    it('returns scoped analytics without totalUsers for Member', async () => {
      const token = jwt.sign({ id: 'member-1' }, process.env.JWT_SECRET);
      mockUser.findById.mockResolvedValue({
        _id: 'member-1',
        role: 'Member',
        isActive: true,
      });
      mockTask.find.mockResolvedValue([
        { status: 'Completed', priority: 'Medium' },
        { status: 'Pending', priority: 'Low' },
      ]);

      const res = await request(app)
        .get('/api/analytics')
        .set('Cookie', [`token=${token}`]);

      expect(res.status).toBe(200);
      expect(res.body.total).toBe(2);
      expect(res.body.completionRate).toBe(50);
      expect(res.body.totalUsers).toBeUndefined();
    });

    it('rejects unauthenticated request to analytics (401)', async () => {
      const res = await request(app).get('/api/analytics');

      expect(res.status).toBe(401);
      expect(res.body.message).toBe('Authentication required');
    });
  });
});
