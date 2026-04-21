import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { endPatrol, getCurrentCoordinates, updatePatrolRoute } from "../services/patrolService";
import { RoutePoint } from "../types/domain";

type Props = {
  activePatrolId: string | null;
  setRoute: (route: RoutePoint[]) => void;
  route: RoutePoint[];
  onEndPatrol: () => Promise<void>;
};

export function PatrolScreen({ activePatrolId, route, setRoute, onEndPatrol }: Props) {
  const [isTracking, setIsTracking] = useState(false);
  const [status, setStatus] = useState("Ready");
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const routeLengthText = useMemo(() => `${route.length} points captured`, [route.length]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const startTracking = async () => {
    setIsTracking(true);
    setStatus("Tracking route...");
    timerRef.current = setInterval(async () => {
      try {
        const coords = await getCurrentCoordinates();
        const point: RoutePoint = { ...coords, timestamp: new Date().toISOString() };
        const nextRoute = [...route, point];
        setRoute(nextRoute);
        if (activePatrolId) {
          await updatePatrolRoute(activePatrolId, nextRoute);
        }
      } catch {
        setStatus("Unable to fetch location");
      }
    }, 5000);
  };

  const stopTracking = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setIsTracking(false);
    setStatus("Patrol ended");
    if (activePatrolId) {
      await endPatrol(activePatrolId, route);
    }
    await onEndPatrol();
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Patrol Monitoring</Text>
      <Text>Current status: {status}</Text>
      <Text>{routeLengthText}</Text>
      {!isTracking ? (
        <Pressable style={styles.button} onPress={startTracking} disabled={!activePatrolId}>
          <Text style={styles.buttonText}>Track Route</Text>
        </Pressable>
      ) : (
        <Pressable style={[styles.button, styles.endButton]} onPress={stopTracking}>
          <Text style={styles.buttonText}>End Patrol</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 10, marginTop: 18, backgroundColor: "#fff", padding: 14, borderRadius: 12 },
  heading: { fontSize: 18, fontWeight: "700" },
  button: { backgroundColor: "#0f766e", padding: 12, borderRadius: 8, alignItems: "center" },
  endButton: { backgroundColor: "#b91c1c" },
  buttonText: { color: "#fff", fontWeight: "600" }
});
