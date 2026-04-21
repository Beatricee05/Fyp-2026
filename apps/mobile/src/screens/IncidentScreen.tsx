import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { createIncident, pickEvidenceImage, uploadEvidence } from "../services/incidentService";
import { addPendingItem } from "../store/offlineStore";
import { getCurrentCoordinates } from "../services/patrolService";

type Props = {
  activePatrolId: string | null;
};

const violationTypes = ["Illegal fishing", "Unauthorized vessel", "Gear violation", "Protected area intrusion"];

export function IncidentScreen({ activePatrolId }: Props) {
  const [type, setType] = useState(violationTypes[0]);
  const [description, setDescription] = useState("");
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const selectImage = async () => {
    const uri = await pickEvidenceImage();
    if (uri) setImageUri(uri);
  };

  const submitIncident = async () => {
    if (!activePatrolId) {
      setStatus("Start a patrol first");
      return;
    }

    try {
      const coords = await getCurrentCoordinates();
      const payload = {
        patrol_id: activePatrolId,
        type,
        description,
        latitude: coords.latitude,
        longitude: coords.longitude,
        created_at: new Date().toISOString()
      };
      const incidentId = await createIncident(payload);
      if (imageUri) {
        await uploadEvidence(incidentId, imageUri);
      }
      setStatus("Incident reported");
      setDescription("");
      setImageUri(null);
    } catch {
      const coords = await getCurrentCoordinates();
      await addPendingItem({
        kind: "incident",
        payload: {
          patrol_id: activePatrolId,
          type,
          description,
          latitude: coords.latitude,
          longitude: coords.longitude,
          created_at: new Date().toISOString()
        },
        imageUri: imageUri ?? undefined
      });
      setStatus("Saved offline. Sync later.");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Incident Reporting</Text>
      <Text>Violation type</Text>
      <View style={styles.row}>
        {violationTypes.map((value) => (
          <Pressable key={value} style={[styles.choice, value === type && styles.choiceActive]} onPress={() => setType(value)}>
            <Text style={value === type ? styles.choiceTextActive : undefined}>{value}</Text>
          </Pressable>
        ))}
      </View>
      <TextInput
        placeholder="Describe the incident"
        multiline
        style={[styles.input, styles.multiline]}
        value={description}
        onChangeText={setDescription}
      />
      <Pressable style={styles.button} onPress={selectImage}>
        <Text style={styles.buttonText}>{imageUri ? "Image selected" : "Pick evidence image"}</Text>
      </Pressable>
      <Pressable style={[styles.button, styles.submit]} onPress={submitIncident}>
        <Text style={styles.buttonText}>Submit Incident</Text>
      </Pressable>
      {status ? <Text>{status}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 10, marginTop: 18, backgroundColor: "#fff", padding: 14, borderRadius: 12 },
  heading: { fontSize: 18, fontWeight: "700" },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  choice: { borderWidth: 1, borderColor: "#94a3b8", borderRadius: 999, paddingVertical: 6, paddingHorizontal: 10 },
  choiceActive: { backgroundColor: "#0f766e", borderColor: "#0f766e" },
  choiceTextActive: { color: "#fff" },
  input: { borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 8, padding: 10, backgroundColor: "#fff" },
  multiline: { minHeight: 90, textAlignVertical: "top" },
  button: { backgroundColor: "#1d4ed8", padding: 11, borderRadius: 8, alignItems: "center" },
  submit: { backgroundColor: "#0f766e" },
  buttonText: { color: "#fff", fontWeight: "600" }
});
