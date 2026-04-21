import AsyncStorage from "@react-native-async-storage/async-storage";
import { PendingItem } from "../types/domain";
import { createPatrol } from "../services/patrolService";
import { createIncident, uploadEvidence } from "../services/incidentService";

const PENDING_KEY = "pending_sync_items";

export async function getPendingItems(): Promise<PendingItem[]> {
  const raw = await AsyncStorage.getItem(PENDING_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as PendingItem[];
  } catch {
    return [];
  }
}

export async function addPendingItem(item: PendingItem) {
  const current = await getPendingItems();
  await AsyncStorage.setItem(PENDING_KEY, JSON.stringify([...current, item]));
}

export async function clearPendingItems() {
  await AsyncStorage.removeItem(PENDING_KEY);
}

export async function syncPendingData(userId: string) {
  const queue = await getPendingItems();
  const failed: PendingItem[] = [];

  for (const item of queue) {
    try {
      if (item.kind === "patrol") {
        await createPatrol(userId, item.payload);
      } else {
        const incidentId = await createIncident(item.payload);
        if (item.imageUri) {
          await uploadEvidence(incidentId, item.imageUri);
        }
      }
    } catch {
      failed.push(item);
    }
  }

  await AsyncStorage.setItem(PENDING_KEY, JSON.stringify(failed));
  return { attempted: queue.length, failed: failed.length };
}
