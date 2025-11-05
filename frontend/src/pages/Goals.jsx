import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import toast from 'react-hot-toast';

const Goals = () => {
  const [formData, setFormData] = useState({
    type: 'steps',
    target: '',
    period: 'daily',
  });
  const [showForm, setShowForm] = useState(false);

  const queryClient = useQueryClient();

  const { data: goals, isLoading } = useQuery({
    queryKey: ['goals'],
    queryFn: async () => {
      const res = await api.get('/goals');
      return res.data.goals;
    },
  });

  const { data: progress } = useQuery({
    queryKey: ['goals-progress'],
    queryFn: async () => {
      const res = await api.get('/goals/progress');
      return res.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const res = await api.post('/goals', data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['goals']);
      queryClient.invalidateQueries(['goals-progress']);
      toast.success('Goal created successfully');
      setFormData({ type: 'steps', target: '', period: 'daily' });
      setShowForm(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      await api.delete(`/goals/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['goals']);
      queryClient.invalidateQueries(['goals-progress']);
      toast.success('Goal deleted successfully');
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const res = await api.put(`/goals/${id}`, data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['goals']);
      queryClient.invalidateQueries(['goals-progress']);
      toast.success('Goal updated successfully');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    createMutation.mutate({
      type: formData.type,
      target: parseFloat(formData.target),
      period: formData.period,
    });
  };

  const progressMap = {};
  if (progress?.progress) {
    progress.progress.forEach((p) => {
      progressMap[p.goalId] = p;
    });
  }

  if (isLoading) {
    return <div className="text-center py-12">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Goals</h1>
          <p className="mt-2 text-sm text-gray-600">Set and track your health goals</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700"
        >
          {showForm ? 'Cancel' : '+ New Goal'}
        </button>
      </div>

      {showForm && (
        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-xl font-semibold mb-4">Create New Goal</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Type</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                required
              >
                <option value="steps">Steps</option>
                <option value="calories">Calories</option>
                <option value="water">Water Intake</option>
                <option value="sleep">Sleep Hours</option>
                <option value="workouts">Workouts</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Target</label>
              <input
                type="number"
                value={formData.target}
                onChange={(e) => setFormData({ ...formData, target: e.target.value })}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                required
                min="0"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Period</label>
              <select
                value={formData.period}
                onChange={(e) => setFormData({ ...formData, period: e.target.value })}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="w-full bg-primary-600 text-white py-2 px-4 rounded-md hover:bg-primary-700 disabled:opacity-50"
            >
              {createMutation.isPending ? 'Creating...' : 'Create Goal'}
            </button>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6">
        {goals && goals.length > 0 ? (
          goals.map((goal) => {
            const prog = progressMap[goal._id];
            return (
              <div key={goal._id} className="bg-white shadow rounded-lg p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-semibold capitalize">{goal.type}</h3>
                    <p className="text-sm text-gray-600">
                      Target: {goal.target} ({goal.period})
                    </p>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() =>
                        updateMutation.mutate({
                          id: goal._id,
                          data: { isActive: !goal.isActive },
                        })
                      }
                      className={`px-3 py-1 rounded text-sm ${
                        goal.isActive
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {goal.isActive ? 'Active' : 'Inactive'}
                    </button>
                    <button
                      onClick={() => deleteMutation.mutate(goal._id)}
                      className="bg-red-100 text-red-800 px-3 py-1 rounded text-sm hover:bg-red-200"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                {prog && (
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Progress</span>
                      <span>
                        {prog.currentValue} / {prog.target} ({prog.progressPercentage}%)
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all ${
                          prog.achieved ? 'bg-green-600' : 'bg-primary-600'
                        }`}
                        style={{ width: `${Math.min(prog.progressPercentage, 100)}%` }}
                      />
                    </div>
                    {prog.achieved && (
                      <p className="text-sm text-green-600 mt-2">🎉 Goal achieved!</p>
                    )}
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="bg-white shadow rounded-lg p-6 text-center text-gray-500">
            No goals set yet. Create your first goal to get started!
          </div>
        )}
      </div>
    </div>
  );
};

export default Goals;

