import { View, Text, StyleSheet } from "react-native";

export default function MapTab() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>FuelFinder UK</Text>
      <Text>Map view coming soon - will show nearby stations with price-coloured pins</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center", padding: 20 },
  title: { fontSize: 24, fontWeight: "bold", marginBottom: 10 },
});
