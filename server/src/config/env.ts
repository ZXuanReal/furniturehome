import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT || 5000),
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  DATABASE_URL:
    process.env.DATABASE_URL ||
    'postgresql://furnihome:furnihome_dev_password@localhost:5432/furnihome_db?schema=public',
  JWT_ACCESS_SECRET:
    process.env.JWT_ACCESS_SECRET || 'furnihome_dev_access_secret_change_me_in_prod_32chars',
  JWT_REFRESH_SECRET:
    process.env.JWT_REFRESH_SECRET || 'furnihome_dev_refresh_secret_change_me_in_prod_32chars',
  JWT_ACCESS_EXPIRES_IN: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
  GEMINI_CHAT_MODEL: process.env.GEMINI_CHAT_MODEL || 'gemini-2.5-flash',
  GEMINI_IMAGE_MODEL: process.env.GEMINI_IMAGE_MODEL || 'gemini-2.5-flash-image',
  TRYON_MODE: (process.env.TRYON_MODE === 'live' ? 'live' : 'mock') as 'mock' | 'live',
  // 70% Free Tier Google AI Studio safety caps
  GEMINI_CHAT_RPM_LIMIT: Number(process.env.GEMINI_CHAT_RPM_LIMIT || 10),
  GEMINI_CHAT_TPM_LIMIT: Number(process.env.GEMINI_CHAT_TPM_LIMIT || 175000),
  GEMINI_CHAT_RPD_LIMIT: Number(process.env.GEMINI_CHAT_RPD_LIMIT || 350),
  GEMINI_IMAGE_RPM_LIMIT: Number(process.env.GEMINI_IMAGE_RPM_LIMIT || 2),
  GEMINI_IMAGE_TPM_LIMIT: Number(process.env.GEMINI_IMAGE_TPM_LIMIT || 7000),
  GEMINI_IMAGE_RPD_LIMIT: Number(process.env.GEMINI_IMAGE_RPD_LIMIT || 7),
  GEMINI_CHAT_CONCURRENCY: Number(process.env.GEMINI_CHAT_CONCURRENCY || 2),
  GEMINI_IMAGE_CONCURRENCY: Number(process.env.GEMINI_IMAGE_CONCURRENCY || 1),
  GEMINI_QUEUE_MAX_SIZE: Number(process.env.GEMINI_QUEUE_MAX_SIZE || 20),
};
