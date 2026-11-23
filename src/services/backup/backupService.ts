import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import {
  exportDatabaseSnapshot,
  importDatabaseSnapshot,
} from '@/database/repositories';
import { today } from '@/utils/date';

export async function exportBackupToFile(): Promise<string> {
  const snapshot = await exportDatabaseSnapshot();
  const json = JSON.stringify(snapshot, null, 2);
  const filename = `shaper-backup-${today()}.json`;

  if (Platform.OS === 'web') {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    return filename;
  }

  const file = new File(Paths.document, filename);
  if (!file.exists) {
    file.create();
  }
  await file.write(json);

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      dialogTitle: 'Export SHAPER Backup',
    });
  }
  return file.uri;
}

export async function importBackupFromPicker(): Promise<boolean> {
  const res = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain'],
    copyToCacheDirectory: true,
  });
  if (res.canceled || !res.assets?.length) return false;

  const uri = res.assets[0].uri;
  let raw = '';
  if (Platform.OS === 'web') {
    const r = await fetch(uri);
    raw = await r.text();
  } else {
    const file = new File(uri);
    raw = await file.text();
  }
  const parsed = JSON.parse(raw);
  await importDatabaseSnapshot(parsed);
  return true;
}
