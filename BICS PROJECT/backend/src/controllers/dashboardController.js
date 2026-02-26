const Task = require("../models/Task");
const WorkflowHistory = require("../models/WorkflowHistory");
const { isAdminRole } = require("../constants/roles");

const getDashboard = async (req, res, next) => {
  try {
    const isAdmin = isAdminRole(req.user.role);
    const baseFilter = isAdmin
      ? {}
      : { $or: [{ assignedTo: req.user._id }, { createdBy: req.user._id }] };
    const aggregationMatch = isAdmin
      ? {}
      : {
          $or: [{ assignedTo: req.user._id }, { createdBy: req.user._id }]
        };

    const totalTasks = await Task.countDocuments(baseFilter);
    const completedTasks = await Task.countDocuments({ ...baseFilter, stage: "Completed" });
    const pendingTasks = await Task.countDocuments({ ...baseFilter, stage: { $ne: "Completed" } });
    const completionRate = totalTasks ? Number(((completedTasks / totalTasks) * 100).toFixed(1)) : 0;

    const performanceRaw = await Task.aggregate([
      { $match: { ...aggregationMatch, assignedTo: { $ne: null } } },
      {
        $group: {
          _id: "$assignedTo",
          total: { $sum: 1 },
          completed: {
            $sum: {
              $cond: [{ $eq: ["$stage", "Completed"] }, 1, 0]
            }
          }
        }
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user"
        }
      },
      {
        $unwind: {
          path: "$user",
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $project: {
          _id: 0,
          userId: "$_id",
          userName: { $ifNull: ["$user.name", "Unknown User"] },
          userEmail: "$user.email",
          total: 1,
          completed: 1
        }
      }
    ]);
    const performance = performanceRaw.map((item) => ({
      ...item,
      completionRate: item.total ? Number(((item.completed / item.total) * 100).toFixed(1)) : 0
    }));

    const byStage = await Task.aggregate([
      { $match: aggregationMatch },
      { $group: { _id: "$stage", value: { $sum: 1 } } },
      { $project: { _id: 0, name: "$_id", value: 1 } }
    ]);

    const byPriority = await Task.aggregate([
      { $match: aggregationMatch },
      { $group: { _id: "$priority", value: { $sum: 1 } } },
      { $project: { _id: 0, name: "$_id", value: 1 } }
    ]);

    const byCategory = await Task.aggregate([
      { $match: aggregationMatch },
      { $group: { _id: "$category", value: { $sum: 1 } } },
      { $project: { _id: 0, name: "$_id", value: 1 } },
      { $sort: { value: -1 } }
    ]);

    const taskIds = await Task.find(baseFilter).select("_id");
    const timeline = await WorkflowHistory.find({
      task: { $in: taskIds.map((task) => task._id) }
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .populate("changedBy", "name")
      .populate("task", "title");
    const timelineEvents = timeline.map((entry) => ({
      _id: entry._id,
      taskTitle: entry.task?.title || "Unknown task",
      fromStage: entry.fromStage || "-",
      toStage: entry.toStage,
      changedBy: entry.changedBy?.name || "Unknown",
      createdAt: entry.createdAt
    }));

    if (!isAdmin) {
      return res.json({
        accessLevel: "employee",
        advancedAnalytics: false,
        totalTasks,
        completedTasks,
        pendingTasks,
        completionRate,
        charts: {
          byStage
        },
        timeline: timelineEvents
      });
    }

    res.json({
      accessLevel: "admin",
      advancedAnalytics: true,
      totalTasks,
      completedTasks,
      pendingTasks,
      completionRate,
      performance,
      charts: {
        byStage,
        byPriority,
        byCategory
      },
      timeline: timelineEvents
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDashboard };
