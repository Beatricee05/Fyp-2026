import * as ImagePicker from "expo-image-picker";
import { supabase } from "./supabase";
import { IncidentInsertInput } from "../types/domain";

export async function pickEvidenceImage() {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    quality: 0.8
  });
  if (result.canceled) return null;
  return result.assets[0].uri;
}

export async function createIncident(input: IncidentInsertInput) {
  const { data, error } = await supabase.from("incidents").insert(input).select("id").single();
  if (error) throw error;
  return data.id as string;
}

export async function uploadEvidence(incidentId: string, imageUri: string) {
  const response = await fetch(imageUri);
  const arrayBuffer = await response.arrayBuffer();
  const filePath = `${incidentId}/${Date.now()}.jpg`;

  const { error: storageError } = await supabase.storage
    .from("evidence")
    .upload(filePath, arrayBuffer, { contentType: "image/jpeg", upsert: false });
  if (storageError) throw storageError;

  const { data } = supabase.storage.from("evidence").getPublicUrl(filePath);

  const { error: dbError } = await supabase.from("evidence").insert({
    incident_id: incidentId,
    image_url: data.publicUrl
  });
  if (dbError) throw dbError;

  return data.publicUrl;
}
