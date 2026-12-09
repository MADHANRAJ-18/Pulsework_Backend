import Task from '../models/Task.js';
import User from '../models/User.js';

function buildTaskScope(user) {
  if (user.role === 'Admin') return {};
  return { $or: [{ createdBy: user._id }, { assignedTo: user._id }] };
}

export async function getDashboard(req, res, next) {
  try {
    const scope = buildTaskScope(req.user);
    const tasks = await Task.find(scope)
      .populate('assignedTo', 'name email role')
      .populate('createdBy', 'name email')
      .sort({ updatedAt: -1 });

    const stats = {
      total: tasks.length,
      pending: tasks.filter((t) => t.status === 'Pending').length,
      inProgress: tasks.filter((t) => t.status === 'In Progress').length,
      completed: tasks.filter((t) => t.status === 'Completed').length,
    };

    return res.json({
      stats,
      recentTasks: tasks.slice(0, 6),
    });
  } catch (err) {
    return next(err);
  }
}

export async function getAnalytics(req, res, next) {
  try {
    const scope = buildTaskScope(req.user);
    const tasks = await Task.find(scope);

    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === 'Completed').length;

    const byStatus = {
      Pending: tasks.filter((t) => t.status === 'Pending').length,
      'In Progress': tasks.filter((t) => t.status === 'In Progress').length,
      Completed: completed,
    };

    const byPriority = {
      Low: tasks.filter((t) => t.priority === 'Low').length,
      Medium: tasks.filter((t) => t.priority === 'Medium').length,
      High: tasks.filter((t) => t.priority === 'High').length,
    };

    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    const totalUsers = req.user.role === 'Admin' ? await User.countDocuments() : undefined;

    return res.json({
      total,
      completionRate,
      byStatus,
      byPriority,
      ...(totalUsers !== undefined ? { totalUsers } : {}),
    });
  } catch (err) {
    return next(err);
  }
}
