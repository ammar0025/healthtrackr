import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';

const Analytics = () => {
  const { data: weekly, isLoading } = useQuery({
    queryKey: ['analytics-weekly'],
    queryFn: async () => {
      const res = await api.get('/analytics/weekly');
      return res.data;
    },
  });

  if (isLoading) {
    return <div className="text-center py-12">Loading...</div>;
  }

  const chartData = weekly?.trends?.dates?.map((date, index) => ({
    date: format(new Date(date), 'MMM dd'),
    steps: weekly.trends.steps[index],
    caloriesConsumed: weekly.trends.caloriesConsumed[index],
    caloriesBurned: weekly.trends.caloriesBurned[index],
    waterIntake: weekly.trends.waterIntake[index],
    sleepHours: weekly.trends.sleepHours[index],
    workouts: weekly.trends.workouts[index],
    healthScore: weekly.trends.healthScores[index],
  })) || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Analytics</h1>
        <p className="mt-2 text-sm text-gray-600">Weekly trends and insights</p>
      </div>

      {/* Averages */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-white overflow-hidden shadow rounded-lg p-5">
          <div className="text-sm font-medium text-gray-500">Avg Steps</div>
          <div className="text-2xl font-bold text-gray-900">{weekly?.averages?.steps || 0}</div>
        </div>
        <div className="bg-white overflow-hidden shadow rounded-lg p-5">
          <div className="text-sm font-medium text-gray-500">Avg Calories</div>
          <div className="text-2xl font-bold text-gray-900">{weekly?.averages?.caloriesConsumed || 0}</div>
        </div>
        <div className="bg-white overflow-hidden shadow rounded-lg p-5">
          <div className="text-sm font-medium text-gray-500">Avg Water</div>
          <div className="text-2xl font-bold text-gray-900">{weekly?.averages?.waterIntake || 0}ml</div>
        </div>
        <div className="bg-white overflow-hidden shadow rounded-lg p-5">
          <div className="text-sm font-medium text-gray-500">Avg Sleep</div>
          <div className="text-2xl font-bold text-gray-900">{weekly?.averages?.sleepHours || 0}h</div>
        </div>
      </div>

      {/* Charts */}
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Steps Trend</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="steps" stroke="#0ea5e9" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Calories Comparison</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="caloriesConsumed" fill="#ef4444" name="Consumed" />
            <Bar dataKey="caloriesBurned" fill="#f59e0b" name="Burned" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white shadow rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Water Intake</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="waterIntake" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white shadow rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Sleep Hours</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="sleepHours" stroke="#8b5cf6" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Health Score Trend</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis domain={[0, 100]} />
            <Tooltip />
            <Line type="monotone" dataKey="healthScore" stroke="#10b981" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default Analytics;

