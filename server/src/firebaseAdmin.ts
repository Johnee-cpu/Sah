import admin from 'firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

interface FirebaseAppletConfig {
  projectId: string;
  firestoreDatabaseId: string;
}

function loadConfig(): FirebaseAppletConfig {
  const candidates = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(__dirname, '..', '..', 'firebase-applet-config.json'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      return JSON.parse(fs.readFileSync(p, 'utf8')) as FirebaseAppletConfig;
    }
  }
  return {
    projectId: process.env.GOOGLE_CLOUD_PROJECT || process.env.GCLOUD_PROJECT || 'active-nirvana-03zd3',
    firestoreDatabaseId: process.env.FIRESTORE_DATABASE_ID || 'sah-db',
  };
}

export const firebaseCfg = loadConfig();

const app = admin.apps.length
  ? admin.app()
  : admin.initializeApp({
      projectId: firebaseCfg.projectId,
    });

export const adminAuth = getAuth(app);
export const db = getFirestore(app, firebaseCfg.firestoreDatabaseId);
