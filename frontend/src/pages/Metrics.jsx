import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const Metrics = () => {
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [formData, setFormData] = useState({
    steps: '',
    caloriesConsumed: '',
    caloriesBurned: '',
    waterIntake: '',
    sleepHours: '',
  });
  const [workoutData, setWorkoutData] = useState({
    type: 'cardio',
    duration: '',
    caloriesBurned: '',
    notes: '',
  });

  const queryClient = useQueryClient();

  const { data: metric, isLoading } = useQuery({
    queryKey: ['metrics', selectedDate],
    queryFn: async () => {
      const res = await api.get(`/metrics/daily?date=${selectedDate}`);
      return res.data.metric;
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data) => {
      const res = await api.post('/metrics', { ...data, date: selectedDate });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['metrics', selectedDate]);
      toast.success('Metrics updated successfully');
      setFormData({
        steps: '',
        caloriesConsumed: '',
        caloriesBurned: '',
        waterIntake: '',
        sleepHours: '',
      });
    },
  });

  const workoutMutation = useMutation({
    mutationFn: async (data) => {
      const res = await api.post('/metrics/workout', { ...data, date: selectedDate });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['metrics', selectedDate]);
      toast.success('Workout added successfully');
      setWorkoutData({
        type: 'cardio',
        duration: '',
        caloriesBurned: '',
        notes: '',
      });
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const data = {};
    Object.keys(formData).forEach((key) => {
      if (formData[key] !== '') {
        data[key] = parseFloat(formData[key]);
      }
    });
    if (Object.keys(data).length > 0) {
      updateMutation.mutate(data);
    }
  };

  const handleWorkoutSubmit = (e) => {
    e.preventDefault();
    workoutMutation.mutate({
      type: workoutData.type,
      duration: parseInt(workoutData.duration),
      caloriesBurned: parseFloat(workoutData.caloriesBurned) || 0,
      notes: workoutData.notes,
    });
  };

  if (isLoading) {
    return <div className="text-center py-12">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Daily Metrics</h1>
        <p className="mt-2 text-sm text-gray-600">Track your daily health metrics</p>
      </div>

      <div className="bg-white shadow rounded-lg p-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Select Date
        </label>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="border border-gray-300 rounded-md px-3 py-2"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Current Metrics Display */}
        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-xl font-semibold mb-4">Today's Metrics</h2>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600">Steps:</span>
              <span className="font-medium">{metric?.steps || 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Calories Consumed:</span>
              <span className="font-medium">{metric?.caloriesConsumed || 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Calories Burned:</span>
              <span className="font-medium">{metric?.caloriesBurned || 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Water Intake:</span>
              <span className="font-medium">{metric?.waterIntake || 0} ml</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Sleep Hours:</span>
              <span className="font-medium">{metric?.sleepHours || 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Workouts:</span>
              <span className="font-medium">{metric?.workouts?.length || 0}</span>
            </div>
          </div>
        </div>

        {/* Update Metrics Form */}
        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-xl font-semibold mb-4">Update Metrics</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Steps</label>
              <input
                type="number"
                value={formData.steps}
                onChange={(e) => setFormData({ ...formData, steps: e.target.value })}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                placeholder="Enter steps"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Calories Consumed</label>
              <input
                type="number"
                value={formData.caloriesConsumed}
                onChange={(e) => setFormData({ ...formData, caloriesConsumed: e.target.value })}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                placeholder="Enter calories"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Calories Burned</label>
              <input
                type="number"
                value={formData.caloriesBurned}
                onChange={(e) => setFormData({ ...formData, caloriesBurned: e.target.value })}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                placeholder="Enter calories burned"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Water Intake (ml)</label>
              <input
                type="number"
                value={formData.waterIntake}
                onChange={(e) => setFormData({ ...formData, waterIntake: e.target.value })}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                placeholder="Enter water intake"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Sleep Hours</label>
              <input
                type="number"
                step="0.1"
                value={formData.sleepHours}
                onChange={(e) => setFormData({ ...formData, sleepHours: e.target.value })}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                placeholder="Enter sleep hours"
              />
            </div>
            <button
              type="submit"
              disabled={updateMutation.isPending}
              className="w-full bg-primary-600 text-white py-2 px-4 rounded-md hover:bg-primary-700 disabled:opacity-50"
            >
              {updateMutation.isPending ? 'Updating...' : 'Update Metrics'}
            </button>
          </form>
        </div>
      </div>

      {/* Workouts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-xl font-semibold mb-4">Recent Workouts</h2>
          {metric?.workouts && metric.workouts.length > 0 ? (
            <div className="space-y-3">
              {metric.workouts.map((workout, index) => (
                <div key={index} className="border-b pb-3">
                  <div className="flex justify-between">
                    <span className="font-medium capitalize">{workout.type}</span>
                    <span className="text-gray-600">{workout.duration} min</span>
                  </div>
                  <div className="text-sm text-gray-500">
                    {workout.caloriesBurned} calories burned
                  </div>
                  {workout.notes && (
                    <div className="text-sm text-gray-600 mt-1">{workout.notes}</div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500">No workouts logged for this date</p>
          )}
        </div>

        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-xl font-semibold mb-4">Add Workout</h2>
          <form onSubmit={handleWorkoutSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Type</label>
              <select
                value={workoutData.type}
                onChange={(e) => setWorkoutData({ ...workoutData, type: e.target.value })}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
              >
                <option value="cardio">Cardio</option>
                <option value="strength">Strength</option>
                <option value="yoga">Yoga</option>
                <option value="running">Running</option>
                <option value="cycling">Cycling</option>
                <option value="swimming">Swimming</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Duration (minutes)</label>
              <input
                type="number"
                value={workoutData.duration}
                onChange={(e) => setWorkoutData({ ...workoutData, duration: e.target.value })}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Calories Burned</label>
              <input
                type="number"
                value={workoutData.caloriesBurned}
                onChange={(e) => setWorkoutData({ ...workoutData, caloriesBurned: e.target.value })}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                placeholder="Optional"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Notes</label>
              <textarea
                value={workoutData.notes}
                onChange={(e) => setWorkoutData({ ...workoutData, notes: e.target.value })}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                rows="3"
                placeholder="Optional notes"
              />
            </div>
            <button
              type="submit"
              disabled={workoutMutation.isPending}
              className="w-full bg-primary-600 text-white py-2 px-4 rounded-md hover:bg-primary-700 disabled:opacity-50"
            >
              {workoutMutation.isPending ? 'Adding...' : 'Add Workout'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Metrics;

