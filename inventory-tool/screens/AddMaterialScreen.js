/**
 * AddMaterialScreen
 * -----------------
 * Purpose:
 *   Form screen for creating a new material in the inventory.
 *   Works in two scopes:
 *     - Project scope (when `route.params.projectId` is provided): saves under that project.
 *     - Global scope (no `projectId`): saves to the global store and navigates to 'Home'.
 *
 * External contracts:
 *   - Storage utils:
 *       getDataP(projectId, key)  -> Promise<any[] | undefined>
 *       saveDataP(projectId, key, value) -> Promise<void>
 *     Key used here: 'materials'
 *
 *   - Navigation:
 *       - If projectId exists: on success -> navigation.goBack()
 *       - Else (global flow): navigation.navigate('Home')
 *     Ensure a 'Home' route exists in your navigator if you rely on the global flow.
 *
 * Data model (Material):
 *   {
 *     id: number (ms timestamp),
 *     name: string,
 *     category: 'Cement' | 'Sand' | 'Blocks' | 'Steel' | 'Paint' | 'Other',
 *     quantity: number,             // >= 0
 *     reorder_level: number,        // >= 0
 *     unit_cost: number,            // >= 0
 *     purchase_date: string,        // 'YYYY-MM-DD'
 *     selling_price: number         // >= 0 (defaults to 0 if empty)
 *   }
 *
 * Validation:
 *   - All fields except selling_price are required.
 *   - numeric fields must be non-negative and valid numbers.
 *   - selling_price, if provided, must be a non-negative number.
 *
 * UX notes:
 *   - Category selection uses chips; update `categoryOptions` to add/edit categories.
 *   - Consider replacing the purchase_date text input with a DatePicker for better UX.
 *
 * Known assumptions:
 *   - `ScreenWrapper` is a layout component providing safe area and padding.
 *   - `ScrreenWrapperr` import path appears misspelled; confirm actual filename.
 *
 * Example usage:
 *   navigation.navigate('AddMaterial', { projectId: 'abc123' })
 */

import { useMemo, useState } from 'react';
import { View, Text, TextInput, Button, StyleSheet, Alert, TouchableOpacity } from 'react-native';
import ScreenWrapper from '../components/ScrreenWrapperr'; 
import { getDataP, saveDataP } from '../utils/projectStorage';

export default function AddMaterialScreen({ navigation, route }) {
  // Determine scope based on presence of projectId
  const projectId = route && route.params ? route.params.projectId : null;
  const scope = useMemo(() => (projectId ? 'project' : 'global'), [projectId]);

  // Local form state
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [quantity, setQuantity] = useState('');
  const [reorderLevel, setReorderLevel] = useState('');
  const [unitCost, setUnitCost] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');

  /**
   * saveMaterial
   * ------------
   * Validates user input, builds a Material object, appends to existing
   * (project/global) list, persists via saveDataP, gives feedback, then navigates.
   */
  const saveMaterial = async () => {
    try {
      // Basic required-field checks
      if (!name.trim() || !category.trim() || !quantity || !reorderLevel || !unitCost || !purchaseDate) {
        return Alert.alert('Missing Fields', 'Please fill in all fields.');
      }

      // Optional selling price must be a non-negative number if provided
      if (sellingPrice && (isNaN(parseFloat(sellingPrice)) || parseFloat(sellingPrice) < 0)) {
        return Alert.alert('Invalid Selling Price', 'Enter a valid non-negative number.');
      }

      // Parse numeric fields
      const qtyNum = parseInt(quantity, 10);
      const reorderNum = parseInt(reorderLevel, 10);
      const costNum = parseFloat(unitCost);

      if (isNaN(qtyNum) || qtyNum < 0) return Alert.alert('Invalid Quantity', 'Enter a valid number.');
      if (isNaN(reorderNum) || reorderNum < 0) return Alert.alert('Invalid Reorder Level', 'Enter a valid number.');
      if (isNaN(costNum) || costNum < 0) return Alert.alert('Invalid Unit Cost', 'Enter a valid cost.');

      // Load existing list in the appropriate scope (project/global)
      const existing = (await getDataP(projectId, 'materials')) || [];

      // Construct new record
      const newMaterial = {
        id: Date.now(),
        name: name.trim(),
        category: category.trim(),
        quantity: qtyNum,
        reorder_level: reorderNum,
        unit_cost: costNum,
        purchase_date: purchaseDate.trim(),                           // expects 'YYYY-MM-DD'
        selling_price: sellingPrice ? parseFloat(sellingPrice) : 0,
      };

      // Append & persist
      existing.push(newMaterial);
      await saveDataP(projectId, 'materials', existing);

      Alert.alert('Success', `${name.trim()} added to inventory.`);

      // Reset form
      setName(''); setCategory(''); setQuantity(''); setReorderLevel('');
      setUnitCost(''); setPurchaseDate(''); setSellingPrice('');

      // Navigate back in project flow; otherwise go to Home for global flow
      if (projectId) {
        navigation.goBack();
      } else {
        navigation.navigate('Home'); 
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Failed to save material. Please try again.');
    }
  };

  // Category chips (edit as required)
  const categoryOptions = ['Cement', 'Sand', 'Blocks', 'Steel', 'Paint', 'Other'];

  return (
    <ScreenWrapper>
      <View style={styles.container}>
        <Text style={styles.title}>
          {scope === 'project' ? 'Add Project Material' : 'Add New Material'}
        </Text>
        {scope === 'project' && (
          <Text style={{ color: '#555', marginBottom: 4 }}>
            This material will belong to the current project.
          </Text>
        )}

        {/* Material Name */}
        <Text style={styles.label}>Material Name</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Cement (50kg)"
          value={name}
          onChangeText={setName}
        />

        {/* Category (chip selector) */}
        <Text style={styles.label}>Category</Text>
        <View style={styles.categoryContainer}>
          {categoryOptions.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[styles.categoryBtn, category === cat && styles.categorySelected]}
              onPress={() => setCategory(cat)}
            >
              <Text style={category === cat ? styles.categoryTextSelected : styles.categoryText}>
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Quantity */}
        <Text style={styles.label}>Initial Quantity</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          placeholder="e.g. 100"
          value={quantity}
          onChangeText={setQuantity}
        />

        {/* Reorder level */}
        <Text style={styles.label}>Reorder Level</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          placeholder="e.g. 20"
          value={reorderLevel}
          onChangeText={setReorderLevel}
        />

        {/* Selling price (optional) */}
        <Text style={styles.label}>Selling Price</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          placeholder="e.g. 4500"
          value={sellingPrice}
          onChangeText={setSellingPrice}
        />

        {/* Unit cost */}
        <Text style={styles.label}>Unit Cost (₦)</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          placeholder="e.g. 4500"
          value={unitCost}
          onChangeText={setUnitCost}
        />

        {/* Purchase date */}
        <Text style={styles.label}>Purchase Date</Text>
        <TextInput
          style={styles.input}
          placeholder="YYYY-MM-DD"
          value={purchaseDate}
          onChangeText={setPurchaseDate}
        />

        <Button title="Save Material" onPress={saveMaterial} />
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#fff' },
  title: { fontSize: 22, fontWeight: '600', marginBottom: 8 },
  label: { marginTop: 12, marginBottom: 6, fontWeight: '500' },
  input: {
    borderWidth: 1, borderColor: '#ccc', borderRadius: 6,
    padding: 10, marginBottom: 6,
  },
  categoryContainer: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10 },
  categoryBtn: {
    borderWidth: 1, borderColor: '#ccc', borderRadius: 20,
    paddingVertical: 6, paddingHorizontal: 12, margin: 4
  },
  categorySelected: { backgroundColor: '#007bff', borderColor: '#007bff' },
  categoryText: { color: '#333' },
  categoryTextSelected: { color: '#fff', fontWeight: '600' }
});
