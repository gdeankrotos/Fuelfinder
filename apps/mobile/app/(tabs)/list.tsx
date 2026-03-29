import { View, Text, StyleSheet } from "react-native";

export default function ListTab() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Nearby Stations</Text>
      <Text>Sorted by price - cheapest first</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center", padding: 20 },
  title: { fontSize: 24, fontWeight: "bold", marginBottom: 10 },
});
