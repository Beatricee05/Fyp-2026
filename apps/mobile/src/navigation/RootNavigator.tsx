import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { LoginScreen } from "../screens/LoginScreen";
import { SignupScreen } from "../screens/SignupScreen";
import { IncidentScreen } from "../screens/IncidentScreen";
import { PatrolScreen } from "../screens/PatrolScreen";
import { supabase } from "../services/supabase";
import { createPatrol } from "../services/patrolService";
import { RoutePoint } from "../types/domain";
import { addPendingItem, getPendingItems, syncPendingData } from "../store/offlineStore";
import { signOut } from "../services/authService";

type AuthView = "login" | "signup";

export function RootNavigator() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authView, setAuthView] = useState<AuthView>("login");
  const [activePatrolId, setActivePatrolId] = useState<string | null>(null);
  const [route, setRoute] = useState<RoutePoint[]>([]);
  const [patrolType, setPatrolType] = useState<"land" | "water">("land");
  const [status, setStatus] = useState<string | null>(null);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setIsAuthenticated(Boolean(data.session));
    });
    void refreshPendingCount();
  }, []);

  const refreshPendingCount = async () => {
    const items = await getPendingItems();
    setPendingCount(items.length);
  };

  const startPatrol = async () => {
    const userResult = await supabase.auth.getUser();
    const userId = userResult.data.user?.id;
    if (!userId) {
      setStatus("Login required");
      return;
    }

    try {
      const patrolId = await createPatrol(userId, {
        patrol_type: patrolType,
        start_time: new Date().toISOString(),
        route: []
      });
      setActivePatrolId(patrolId);
      setRoute([]);
      setStatus("Patrol started");
    } catch {
      await addPendingItem({
        kind: "patrol",
        payload: {
          patrol_type: patrolType,
          start_time: new Date().toISOString(),
          route: []
        }
      });
      await refreshPendingCount();
      setStatus("Offline: patrol queued for sync");
    }
  };

  const handleSync = async () => {
    const userResult = await supabase.auth.getUser();
    const userId = userResult.data.user?.id;
    if (!userId) return;
    const result = await syncPendingData(userId);
    await refreshPendingCount();
    setStatus(`Sync complete. attempted=${result.attempted}, failed=${result.failed}`);
  };

  if (!isAuthenticated) {
    return authView === "login" ? (
      <LoginScreen onSignedIn={() => setIsAuthenticated(true)} onGoToSignUp={() => setAuthView("signup")} />
    ) : (
      <SignupScreen onSignedUp={() => setAuthView("login")} onBackToLogin={() => setAuthView("login")} />
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>IUU Patrol Mobile</Text>
      <View style={styles.row}>
        <Pressable style={[styles.choice, patrolType === "land" && styles.choiceActive]} onPress={() => setPatrolType("land")}>
          <Text style={patrolType === "land" ? styles.choiceActiveText : undefined}>Land Patrol</Text>
        </Pressable>
        <Pressable style={[styles.choice, patrolType === "water" && styles.choiceActive]} onPress={() => setPatrolType("water")}>
          <Text style={patrolType === "water" ? styles.choiceActiveText : undefined}>Water Patrol</Text>
        </Pressable>
      </View>

      <Pressable style={styles.primaryButton} onPress={startPatrol} disabled={Boolean(activePatrolId)}>
        <Text style={styles.primaryButtonText}>{activePatrolId ? "Patrol Active" : "Start Patrol"}</Text>
      </Pressable>

      <PatrolScreen
        activePatrolId={activePatrolId}
        route={route}
        setRoute={setRoute}
        onEndPatrol={async () => {
          setActivePatrolId(null);
          setRoute([]);
        }}
      />
      <IncidentScreen activePatrolId={activePatrolId} />

      <View style={styles.actions}>
        <Pressable style={styles.secondaryButton} onPress={handleSync}>
          <Text style={styles.secondaryButtonText}>Sync Pending Data ({pendingCount})</Text>
        </Pressable>
        <Pressable
          style={[styles.secondaryButton, styles.logout]}
          onPress={async () => {
            await signOut();
            setIsAuthenticated(false);
          }}
        >
          <Text style={styles.secondaryButtonText}>Logout</Text>
        </Pressable>
      </View>
      {status ? <Text style={styles.status}>{status}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14 },
  title: { fontSize: 24, fontWeight: "700", marginTop: 8 },
  row: { flexDirection: "row", gap: 10 },
  choice: { borderWidth: 1, borderColor: "#94a3b8", borderRadius: 8, paddingVertical: 8, paddingHorizontal: 12 },
  choiceActive: { backgroundColor: "#0f766e", borderColor: "#0f766e" },
  choiceActiveText: { color: "#fff", fontWeight: "600" },
  primaryButton: { backgroundColor: "#0f766e", padding: 12, borderRadius: 8, alignItems: "center" },
  primaryButtonText: { color: "#fff", fontWeight: "600" },
  actions: { gap: 8, marginBottom: 20 },
  secondaryButton: { backgroundColor: "#1d4ed8", padding: 12, borderRadius: 8, alignItems: "center" },
  secondaryButtonText: { color: "#fff", fontWeight: "600" },
  logout: { backgroundColor: "#64748b" },
  status: { color: "#0f172a" }
});
