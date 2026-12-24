import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

const API = process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:8000';
type Role = 'customer' | 'craftsman' | null;

export default function App() {
  const [role, setRole] = useState<Role>(null);
  return (
    <View style={styles.app}>
      <StatusBar style="light" />
      {role === null ? <RoleScreen onSelect={setRole} /> : (
        role === 'customer'
          ? <CustomerScreen onBack={() => setRole(null)} />
          : <CraftsmanScreen onBack={() => setRole(null)} />
      )}
    </View>
  );
}

function RoleScreen({ onSelect }: { onSelect: (role: Role) => void }) {
  return (
    <View style={styles.rolePage}>
      <View style={styles.logo}><Text style={styles.logoText}>ص</Text></View>
      <Text style={styles.brand}>صنايعي مصر</Text>
      <Text style={styles.roleTitle}>اختر نوع الحساب</Text>
      <View style={styles.roleCards}>
        <TouchableOpacity style={styles.roleCard} onPress={() => onSelect('customer')}>
          <Text style={styles.roleIcon}>👤</Text>
          <Text style={styles.roleName}>عميل</Text>
          <Text style={styles.roleHint}>أرسل طلب خدمة وتابع حالته</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.roleCard} onPress={() => onSelect('craftsman')}>
          <Text style={styles.roleIcon}>🔧</Text>
          <Text style={styles.roleName}>صنايعي</Text>
          <Text style={styles.roleHint}>استلم الطلبات المعينة إليك</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function Header({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <View style={styles.header}>
      <TouchableOpacity onPress={onBack}><Text style={styles.back}>› رجوع</Text></TouchableOpacity>
      <Text style={styles.headerTitle}>{title}</Text>
      <View style={{ width: 55 }} />
    </View>
  );
}

function CustomerScreen({ onBack }: { onBack: () => void }) {
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [governorate, setGovernorate] = useState('');
  const [area, setArea] = useState('');
  const [address, setAddress] = useState('');
  const [profession, setProfession] = useState('');
  const [description, setDescription] = useState('');
  const [requests, setRequests] = useState<any[]>([]);
  const [submittedPhone, setSubmittedPhone] = useState('');

  async function submit() {
    if (!name.trim() || !phone.trim() || !governorate.trim() || !area.trim() || !address.trim() || !profession.trim() || !description.trim()) {
      Alert.alert('بيانات ناقصة', 'يرجى استكمال جميع الحقول');
      return;
    }
    try {
      const response = await fetch(`${API}/api/requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, governorate, area, address, profession, description }),
      });
      if (!response.ok) throw new Error();
      setSubmittedPhone(phone);
      setName(''); setPhone(''); setGovernorate(''); setArea(''); setAddress(''); setProfession(''); setDescription('');
      Alert.alert('تم إرسال الطلب', 'سيتم التواصل معك بواسطة فريق صنايعي مصر');
    } catch {
      Alert.alert('تعذر إرسال الطلب', 'تأكد من الاتصال بالخادم وحاول مرة أخرى');
    }
  }

  async function loadRequests() {
    if (!submittedPhone) return;
    try {
      const response = await fetch(`${API}/api/customers/${submittedPhone}/requests`);
      setRequests(await response.json());
    } catch {
      setRequests([]);
    }
  }

  useEffect(() => { loadRequests(); }, [submittedPhone]);

  return (
    <View style={styles.screen}>
      <Header title="طلب خدمة" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.sectionTitle}>بيانات الطلب</Text>
        <Field label="الاسم" value={name} onChange={setName} />
        <Field label="رقم الهاتف" value={phone} onChange={setPhone} keyboardType="phone-pad" />
        <Field label="المحافظة" value={governorate} onChange={setGovernorate} />
        <Field label="المنطقة" value={area} onChange={setArea} />
        <Field label="العنوان بالتفصيل" value={address} onChange={setAddress} />
        <Field label="نوع الصنايعي" value={profession} onChange={setProfession} />
        <Field label="وصف المشكلة" value={description} onChange={setDescription} multiline />
        <TouchableOpacity style={styles.primaryButton} onPress={submit}>
          <Text style={styles.primaryText}>إرسال الطلب</Text>
        </TouchableOpacity>
        {requests.length > 0 && (
          <View style={styles.requests}>
            <Text style={styles.sectionTitle}>طلباتي</Text>
            {requests.map((item) => (
              <View key={item.id} style={styles.requestCard}>
                <Text style={styles.requestNumber}>{item.request_number}</Text>
                <Text style={styles.requestText}>{item.profession}</Text>
                <Text style={styles.status}>{item.status}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function CraftsmanScreen({ onBack }: { onBack: () => void }) {
  const [craftsmanId, setCraftsmanId] = useState('');
  const [requests, setRequests] = useState<any[]>([]);
  const [loaded, setLoaded] = useState(false);

  async function loadRequests() {
    if (!craftsmanId.trim()) {
      Alert.alert('الرقم المطلوب', 'أدخل رقم الصنايعي');
      return;
    }
    try {
      const response = await fetch(`${API}/api/craftsmen/${craftsmanId}/requests`);
      if (!response.ok) throw new Error(await response.text());
      setRequests(await response.json());
      setLoaded(true);
    } catch {
      Alert.alert('تعذر عرض الطلبات', 'تأكد من رقم المعرف واعتماد الحساب');
    }
  }

  return (
    <View style={styles.screen}>
      <Header title="الطلبات المعينة" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.sectionTitle}>رقم الصنايعي</Text>
        <View style={styles.inline}>
          <TextInput
            value={craftsmanId}
            onChangeText={setCraftsmanId}
            keyboardType="number-pad"
            style={[styles.input, { flex: 1 }]}
            placeholder="مثال: 1"
            textAlign="right"
          />
          <TouchableOpacity style={styles.smallButton} onPress={loadRequests}>
            <Text style={styles.primaryText}>عرض</Text>
          </TouchableOpacity>
        </View>
        {loaded && requests.length === 0 && <Text style={styles.empty}>لا توجد طلبات معينة لك حاليًا</Text>}
        {requests.map((item) => (
          <View key={item.id} style={styles.requestCard}>
            <Text style={styles.requestNumber}>{item.request_number}</Text>
            <Text style={styles.requestText}>{item.profession}</Text>
            <Text style={styles.requestText}>{item.description}</Text>
            <Text style={styles.requestText}>{item.governorate} - {item.area}</Text>
            <Text style={styles.status}>{item.status}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

function Field({ label, value, onChange, multiline = false, keyboardType }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  keyboardType?: 'default' | 'phone-pad' | 'number-pad';
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        style={[styles.input, multiline && styles.multiline]}
        multiline={multiline}
        keyboardType={keyboardType}
        textAlign="right"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: '#f4f7fb' },
  rolePage: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#10233e' },
  logo: { width: 68, height: 68, borderRadius: 18, backgroundColor: '#f59e0b', alignItems: 'center', justifyContent: 'center' },
  logoText: { color: '#fff', fontSize: 40, fontWeight: '800' },
  brand: { color: '#fff', fontSize: 24, fontWeight: '800', marginTop: 12, marginBottom: 38 },
  roleTitle: { color: '#dbe7f5', fontSize: 16, marginBottom: 14 },
  roleCards: { width: '100%', gap: 12 },
  roleCard: { width: '100%', alignItems: 'center', backgroundColor: '#fff', borderRadius: 16, padding: 18 },
  roleIcon: { fontSize: 30 }, roleName: { color: '#10233e', fontSize: 20, fontWeight: '800', marginTop: 4 },
  roleHint: { color: '#7b8798', marginTop: 4 },
  screen: { flex: 1, backgroundColor: '#f4f7fb' },
  header: { height: 92, paddingTop: 36, paddingHorizontal: 18, backgroundColor: '#10233e', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: '800' },
  back: { color: '#dbe7f5', fontSize: 14, width: 55 },
  content: { padding: 18, paddingBottom: 40 },
  sectionTitle: { color: '#10233e', fontSize: 17, fontWeight: '800', marginBottom: 12, textAlign: 'right' },
  field: { marginBottom: 10 },
  label: { color: '#4a5568', fontSize: 13, marginBottom: 5, textAlign: 'right' },
  input: { height: 46, backgroundColor: '#fff', borderRadius: 9, borderWidth: 1, borderColor: '#dde5ef', paddingHorizontal: 12 },
  multiline: { height: 88, paddingTop: 10 },
  primaryButton: { height: 50, borderRadius: 10, backgroundColor: '#1769aa', alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  primaryText: { color: '#fff', fontWeight: '800' },
  requests: { marginTop: 24 },
  requestCard: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#edf0f5', padding: 14, marginBottom: 10 },
  requestNumber: { color: '#1769aa', fontWeight: '800', textAlign: 'right' },
  requestText: { color: '#364152', marginTop: 4, textAlign: 'right' },
  status: { alignSelf: 'flex-start', color: '#1769aa', backgroundColor: '#eaf2ff', borderRadius: 20, marginTop: 8, paddingHorizontal: 9, paddingVertical: 4 },
  inline: { flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 14 },
  smallButton: { height: 46, minWidth: 70, backgroundColor: '#1769aa', borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  empty: { textAlign: 'center', color: '#7b8798', marginTop: 30 },
});
