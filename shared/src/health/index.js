import { getKafkaStatus } from '../kafka/index.js';

export const createHealthHandler = ({
  service,
  getMongoStatus,
  isRedisAvailable,
  getRedisClient,
  startTime = Date.now(),
  extra = {},
}) => {
  return async (_req, res) => {
    let redis = 'unavailable';
    if (isRedisAvailable?.()) {
      try {
        await getRedisClient()?.ping();
        redis = 'connected';
      } catch {
        redis = 'error';
      }
    }

    const mongo = getMongoStatus ? await getMongoStatus() : undefined;

    res.json({
      status: 'ok',
      service,
      timestamp: new Date().toISOString(),
      uptime: Math.floor((Date.now() - startTime) / 1000),
      mongodb: mongo,
      redis,
      kafka: getKafkaStatus(),
      ...extra,
    });
  };
};

export const getMongooseStatus = (mongoose) => {
  const states = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };
  return states[mongoose.connection.readyState] || 'unknown';
};
