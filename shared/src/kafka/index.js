import { Kafka, logLevel } from 'kafkajs';
import { KAFKA_TOPICS } from '../constants/index.js';

const brokers = (process.env.KAFKA_BROKERS || 'localhost:9092').split(',');

let kafkaInstance = null;
let kafkaAvailable = false;

const createStubProducer = () => ({
  _stub: true,
  connect: async () => {},
  disconnect: async () => {},
  send: async () => {
    throw new Error('KAFKA_UNAVAILABLE');
  },
});

export const isStubProducer = (producer) => producer?._stub === true;

export const isKafkaAvailable = () => kafkaAvailable;

export const getKafkaStatus = () => (kafkaAvailable ? 'connected' : 'unavailable');

export const getKafka = () => {
  if (!kafkaInstance) {
    kafkaInstance = new Kafka({
      clientId: process.env.KAFKA_CLIENT_ID || 'stock-sim',
      brokers,
      logLevel: logLevel.ERROR,
      retry: { initialRetryTime: 300, retries: 10 },
    });
  }
  return kafkaInstance;
};

export const createProducer = async (clientId) => {
  try {
    const kafka = getKafka();
    const producer = kafka.producer({ allowAutoTopicCreation: true });
    await producer.connect();
    kafkaAvailable = true;
    return producer;
  } catch (err) {
    console.warn(`[Kafka] Producer unavailable (${clientId}):`, err.message);
    kafkaAvailable = false;
    return createStubProducer();
  }
};

export const createConsumer = async (groupId, topics) => {
  try {
    const kafka = getKafka();
    const consumer = kafka.consumer({ groupId, allowAutoTopicCreation: true });
    await consumer.connect();
    for (const topic of topics) {
      await consumer.subscribe({ topic, fromBeginning: false });
    }
    kafkaAvailable = true;
    return consumer;
  } catch (err) {
    console.warn(`[Kafka] Consumer unavailable (${groupId}):`, err.message);
    kafkaAvailable = false;
    return null;
  }
};

export const publishEvent = async (producer, topic, key, value) => {
  if (isStubProducer(producer)) {
    throw new Error('KAFKA_UNAVAILABLE');
  }
  await producer.send({
    topic,
    messages: [
      {
        key: key ? String(key) : undefined,
        value: JSON.stringify(value),
        timestamp: Date.now().toString(),
      },
    ],
  });
};

export const parseMessage = (message) => {
  try {
    return JSON.parse(message.value.toString());
  } catch {
    return null;
  }
};

export { KAFKA_TOPICS };
