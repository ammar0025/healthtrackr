import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import toast from 'react-hot-toast';

const Integrations = () => {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);

  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const res = await api.get('/user/profile');
      return res.data.user;
    },
  });

  const connectFitbitMutation = useMutation({
    mutationFn: async () => {
      const res = await api.get('/integrations/fitbit/connect');
      return res.data;
    },
    onSuccess: (data) => {
      window.location.href = data.authUrl;
    },
  });

  const syncFitbitMutation = useMutation({
    mutationFn: async (date) => {
      const res = await api.post('/integrations/fitbit/sync', { date });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['metrics']);
      toast.success('Data synced successfully');
    },
  });

  const disconnectFitbitMutation = useMutation({
    mutationFn: async () => {
      await api.delete('/integrations/fitbit/disconnect');
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['profile']);
      toast.success('Fitbit disconnected');
    },
  });

  const searchFood = async () => {
    if (!searchQuery.trim()) {
      toast.error('Please enter a food item');
      return;
    }
    try {
      const res = await api.get(`/integrations/nutritionix/search?food=${encodeURIComponent(searchQuery)}`);
      setSearchResults(res.data);
    } catch (error) {
      toast.error('Failed to search food');
    }
  };

  const isFitbitConnected = profile?.integrations?.fitbit?.connected;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Integrations</h1>
        <p className="mt-2 text-sm text-gray-600">Connect external services and search nutrition data</p>
      </div>

      {/* Fitbit Integration */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h2 className="text-xl font-semibold">Fitbit</h2>
            <p className="text-sm text-gray-600">Sync your fitness data from Fitbit</p>
          </div>
          {isFitbitConnected ? (
            <div className="flex space-x-2">
              <button
                onClick={() => syncFitbitMutation.mutate()}
                disabled={syncFitbitMutation.isPending}
                className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700 disabled:opacity-50"
              >
                {syncFitbitMutation.isPending ? 'Syncing...' : 'Sync Now'}
              </button>
              <button
                onClick={() => disconnectFitbitMutation.mutate()}
                disabled={disconnectFitbitMutation.isPending}
                className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 disabled:opacity-50"
              >
                Disconnect
              </button>
            </div>
          ) : (
            <button
              onClick={() => connectFitbitMutation.mutate()}
              disabled={connectFitbitMutation.isPending}
              className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700 disabled:opacity-50"
            >
              {connectFitbitMutation.isPending ? 'Connecting...' : 'Connect Fitbit'}
            </button>
          )}
        </div>
        {isFitbitConnected && (
          <div className="mt-4 p-3 bg-green-50 rounded-md text-sm text-green-800">
            ✓ Fitbit account connected
          </div>
        )}
      </div>

      {/* Nutritionix Search */}
      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-xl font-semibold mb-4">Nutrition Search</h2>
        <p className="text-sm text-gray-600 mb-4">
          Search for nutrition information using Nutritionix API
        </p>
        <div className="flex space-x-2 mb-4">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && searchFood()}
            placeholder="e.g., apple, grilled chicken breast, etc."
            className="flex-1 border border-gray-300 rounded-md px-3 py-2"
          />
          <button
            onClick={searchFood}
            className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700"
          >
            Search
          </button>
        </div>

        {searchResults && (
          <div className="mt-4">
            {searchResults.success && searchResults.foods ? (
              <div className="space-y-4">
                {searchResults.foods.map((food, index) => (
                  <div key={index} className="border rounded-lg p-4">
                    <h3 className="font-semibold text-lg mb-2">{food.name}</h3>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <span className="text-gray-600">Calories:</span>
                        <span className="ml-2 font-medium">{food.calories?.toFixed(0) || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="text-gray-600">Protein:</span>
                        <span className="ml-2 font-medium">{food.protein?.toFixed(1) || 'N/A'}g</span>
                      </div>
                      <div>
                        <span className="text-gray-600">Carbs:</span>
                        <span className="ml-2 font-medium">{food.carbs?.toFixed(1) || 'N/A'}g</span>
                      </div>
                      <div>
                        <span className="text-gray-600">Fat:</span>
                        <span className="ml-2 font-medium">{food.fat?.toFixed(1) || 'N/A'}g</span>
                      </div>
                      {food.servingWeight && (
                        <div className="col-span-2">
                          <span className="text-gray-600">Serving Weight:</span>
                          <span className="ml-2 font-medium">{food.servingWeight}g</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-red-600">{searchResults.message || 'No results found'}</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Integrations;

