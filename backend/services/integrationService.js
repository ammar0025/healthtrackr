const axios = require('axios');

class IntegrationService {
  // Nutritionix API integration
  static async searchFood(query) {
    try {
      const response = await axios.post(
        'https://trackapi.nutritionix.com/v2/natural/nutrients',
        {
          query: query,
        },
        {
          headers: {
            'x-app-id': process.env.NUTRITIONIX_APP_ID,
            'x-app-key': process.env.NUTRITIONIX_APP_KEY,
            'Content-Type': 'application/json',
          },
        }
      );

      return {
        success: true,
        foods: response.data.foods.map(food => ({
          name: food.food_name,
          calories: food.nf_calories,
          protein: food.nf_protein,
          carbs: food.nf_total_carbohydrate,
          fat: food.nf_total_fat,
          servingWeight: food.serving_weight_grams,
        })),
      };
    } catch (error) {
      console.error('Nutritionix API error:', error.response?.data || error.message);
      return {
        success: false,
        message: 'Failed to fetch nutrition data',
      };
    }
  }

  // Fitbit OAuth URL generation
  static getFitbitAuthUrl() {
    const clientId = process.env.FITBIT_CLIENT_ID;
    const redirectUri = encodeURIComponent(process.env.FITBIT_REDIRECT_URI);
    const scope = encodeURIComponent('activity heartrate location nutrition profile settings sleep social weight');
    
    return `https://www.fitbit.com/oauth2/authorize?response_type=code&client_id=${clientId}&redirect_uri=${redirectUri}&scope=${scope}`;
  }

  // Exchange Fitbit authorization code for tokens
  static async exchangeFitbitCode(code) {
    try {
      const response = await axios.post(
        'https://api.fitbit.com/oauth2/token',
        new URLSearchParams({
          client_id: process.env.FITBIT_CLIENT_ID,
          grant_type: 'authorization_code',
          code: code,
          redirect_uri: process.env.FITBIT_REDIRECT_URI,
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'Authorization': `Basic ${Buffer.from(`${process.env.FITBIT_CLIENT_ID}:${process.env.FITBIT_CLIENT_SECRET}`).toString('base64')}`,
          },
        }
      );

      return {
        success: true,
        accessToken: response.data.access_token,
        refreshToken: response.data.refresh_token,
        userId: response.data.user_id,
      };
    } catch (error) {
      console.error('Fitbit token exchange error:', error.response?.data || error.message);
      return {
        success: false,
        message: 'Failed to connect Fitbit account',
      };
    }
  }

  // Fetch Fitbit activity data
  static async fetchFitbitActivity(accessToken, date = null) {
    try {
      const targetDate = date || new Date().toISOString().split('T')[0];
      
      const response = await axios.get(
        `https://api.fitbit.com/1/user/-/activities/date/${targetDate}.json`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
          },
        }
      );

      return {
        success: true,
        data: {
          steps: response.data.summary.steps || 0,
          caloriesBurned: response.data.summary.caloriesOut || 0,
          distance: response.data.summary.distances?.[0]?.distance || 0,
          activeMinutes: response.data.summary.fairlyActiveMinutes + response.data.summary.veryActiveMinutes,
        },
      };
    } catch (error) {
      console.error('Fitbit API error:', error.response?.data || error.message);
      return {
        success: false,
        message: 'Failed to fetch Fitbit data',
      };
    }
  }

  // Refresh Fitbit token
  static async refreshFitbitToken(refreshToken) {
    try {
      const response = await axios.post(
        'https://api.fitbit.com/oauth2/token',
        new URLSearchParams({
          grant_type: 'refresh_token',
          refresh_token: refreshToken,
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'Authorization': `Basic ${Buffer.from(`${process.env.FITBIT_CLIENT_ID}:${process.env.FITBIT_CLIENT_SECRET}`).toString('base64')}`,
          },
        }
      );

      return {
        success: true,
        accessToken: response.data.access_token,
        refreshToken: response.data.refresh_token,
      };
    } catch (error) {
      console.error('Fitbit token refresh error:', error.response?.data || error.message);
      return {
        success: false,
        message: 'Failed to refresh Fitbit token',
      };
    }
  }
}

module.exports = IntegrationService;

