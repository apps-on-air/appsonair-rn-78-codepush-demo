import React, {useEffect, useRef} from 'react';
import {AppState, ScrollView, StyleSheet, Text} from 'react-native';
import codePush, {RemotePackage} from '@code-push-next/react-native-code-push';

const App = () => {
  const appState = useRef(AppState.currentState);

  useEffect(() => {
    codePush.notifyAppReady();

    // Check on app start
    checkAndApplyUpdate();

    // Check when app resumes from background
    const subscription = AppState.addEventListener('change', nextAppState => {
      if (
        appState.current.match(/inactive|background/) &&
        nextAppState === 'active'
      ) {
        checkAndApplyUpdate();
      }
      appState.current = nextAppState;
    });

    return () => subscription.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const checkAndApplyUpdate = async () => {
    try {
      const update = await codePush.checkForUpdate();
      console.log(update);

      if (!update) {
        console.log('[CodePush] No update available');
        return;
      }

      console.log('[CodePush] Update found:', update.label);

      // For mandatory updates, download and restart immediately
      // For optional updates, you might want to show a dialog first
      if (update.isMandatory) {
        await downloadAndRestart(update);
      } else {
        // Optional: Show dialog to user
        // For now, just apply silently
        await downloadAndRestart(update);
      }
    } catch (error) {
      console.error('[CodePush] Error:', error);
    }
  };

  const downloadAndRestart = async (update: RemotePackage) => {
    try {
      const newPackage = await update.download(progress => {
        const percent = Math.round(
          (progress.receivedBytes / progress.totalBytes) * 100,
        );
        console.log(`[CodePush] Download progress: ${percent}%`);
      });

      await newPackage.install(codePush.InstallMode.ON_NEXT_RESTART);

      console.log('[CodePush] Restarting app...');
      codePush.restartApp();
    } catch (error) {
      console.error('[CodePush] Download/Install failed:', error);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.text}>APP</Text>
    </ScrollView>
  );
};

const codePushOptions = {
  checkFrequency: codePush.CheckFrequency.MANUAL,
};

const styles = StyleSheet.create({
  container: {
    rowGap: 20,
    paddingTop: 50,
    minHeight: '100%',
    paddingHorizontal: 20,
    backgroundColor: 'white',
  },
  text: {
    fontSize: 20,
    color: 'black',
  },
});

export default codePush(codePushOptions)(App);
