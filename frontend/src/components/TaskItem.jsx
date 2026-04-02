const priorityColors = {
  high: 'text-red-600 bg-red-50',
  medium: 'text-yellow-600 bg-yellow-50',
  low: 'text-green-600 bg-green-50',
};

const statusLabels = {
  todo: 'To Do',
  in_progress: 'In Progress',
  done: 'Done',
};

export default function TaskItem({ task, onToggleDone, onEdit, onDelete }) {
  const isDone = task.status === 'done';

  return (
    <div className={`bg-white rounded-lg shadow-sm border border-gray-200 p-4 transition-opacity ${isDone ? 'opacity-60' : ''}`}>
      <div className="flex items-start gap-3">
        <button
          onClick={onToggleDone}
          className={`mt-0.5 flex-shrink-0 w-5 h-5 rounded border-2 transition-colors ${
            isDone
              ? 'bg-indigo-600 border-indigo-600 text-white'
              : 'border-gray-300 hover:border-indigo-400'
          }`}
          title={isDone ? 'Mark as to do' : 'Mark as done'}
        >
          {isDone && (
            <svg viewBox="0 0 20 20" fill="currentColor" className="w-full h-full">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          )}
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className={`font-medium ${isDone ? 'line-through text-gray-400' : 'text-gray-900'}`}>
              {task.title}
            </h3>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${priorityColors[task.priority]}`}>
              {task.priority}
            </span>
            {task.status === 'in_progress' && (
              <span className="text-xs px-2 py-0.5 rounded-full font-medium text-blue-600 bg-blue-50">
                In Progress
              </span>
            )}
          </div>

          {task.description && (
            <p className={`text-sm mt-1 ${isDone ? 'text-gray-300' : 'text-gray-500'}`}>
              {task.description}
            </p>
          )}

          <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
            {task.due_date && (
              <span>Due: {new Date(task.due_date).toLocaleDateString()}</span>
            )}
            {task.completed_at && (
              <span>Completed: {new Date(task.completed_at).toLocaleDateString()}</span>
            )}
            <span>Created: {new Date(task.created_at).toLocaleDateString()}</span>
          </div>
        </div>

        <div className="flex gap-1 flex-shrink-0">
          <button
            onClick={onEdit}
            className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
            title="Edit"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </button>
          <button
            onClick={onDelete}
            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
            title="Delete"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
