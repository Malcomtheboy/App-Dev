import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, Easing, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { JourneyGuide } from '@/components/journey-guide';
import { FaithGuide } from '@/components/faith-guide';
import { startTopics, type StartTopic } from '@/data/start-here';
import { useStartHere } from '@/hooks/use-start-here';
import { useExperienceLevel } from '@/hooks/use-experience-level';
import { useTheme } from '@/theme/theme-context';

export default function StartHereScreen() {
  const { colors, isDark } = useTheme();
  const { completed, ready, offline, error, toggle, retry } = useStartHere();
  const { level, ready: levelReady } = useExperienceLevel();
  const [otherTopic, setOtherTopic] = useState<StartTopic | null>(null);
  const [otherPhase, setOtherPhase] = useState<'intro' | 'lesson' | null>(null);
  const [otherStep, setOtherStep] = useState(0);
  const [showWelcome, setShowWelcome] = useState(true);
  const [faithPhase, setFaithPhase] = useState<'intro' | 'lesson' | null>(null);
  const [float] = useState(() => new Animated.Value(0));
  const [welcomeOpacity] = useState(() => new Animated.Value(1));
  const [pageEntrance] = useState(() => new Animated.Value(0));
  const [transitioning, setTransitioning] = useState(false);
  const enteredJourney = useRef(false);
  const exploredCount = startTopics.filter(topic => completed.includes(topic.id)).length;
  const nextTopic = startTopics.find(topic => !completed.includes(topic.id));

  useFocusEffect(useCallback(() => {
    if (!levelReady || level !== 'new' || enteredJourney.current) return;
    welcomeOpacity.setValue(1);
    pageEntrance.setValue(0);
    setTransitioning(false);
    setShowWelcome(true);
  }, [level, levelReady, pageEntrance, welcomeOpacity]));

  useEffect(() => {
    if (showWelcome || !levelReady || level !== 'new') return;
    let active = true;
    let animation: Animated.CompositeAnimation | undefined;
    void AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (!active) return;
      if (reduced) { pageEntrance.setValue(1); return; }
      animation = Animated.timing(pageEntrance, { toValue: 1, duration: 550, easing: Easing.out(Easing.cubic), useNativeDriver: true });
      animation.start();
    }).catch(() => { if (active) pageEntrance.setValue(1); });
    return () => { active = false; animation?.stop(); };
  }, [level, levelReady, pageEntrance, showWelcome]);

  const enterJourney = () => {
    if (transitioning) return;
    setTransitioning(true);
    enteredJourney.current = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (reduced) { setShowWelcome(false); return; }
      Animated.timing(welcomeOpacity, { toValue: 0, duration: 250, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(({ finished }) => {
        if (finished) setShowWelcome(false);
      });
    }).catch(() => setShowWelcome(false));
  };

  useEffect(() => {
    if (!showWelcome || !levelReady || level !== 'new') return;
    let active = true;
    let animation: Animated.CompositeAnimation | undefined;
    void AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (!active || reduced) return;
      animation = Animated.loop(Animated.sequence([
        Animated.timing(float, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(float, { toValue: 0, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]));
      animation.start();
    }).catch(() => {});
    return () => { active = false; animation?.stop(); float.setValue(0); };
  }, [float, level, levelReady, showWelcome]);

  const openTopic = (id: StartTopic['id']) => {
    if (id === 'belief') { setFaithPhase('intro'); return; }
    if (id === 'prophets') { router.push('/prophets'); return; }
    const topic = startTopics.find(item => item.id === id);
    if (topic) { setOtherStep(0); setOtherTopic(topic); setOtherPhase('intro'); }
  };

  if (!levelReady || level !== 'new') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
        {!levelReady ? <ActivityIndicator style={styles.loading} color={colors.accent} /> : (
          <View style={styles.content}>
            <TouchableOpacity onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Go back" style={[styles.back, { backgroundColor: colors.surface, borderColor: colors.border }]}><Ionicons name="arrow-back" size={20} color={colors.textPrimary} /></TouchableOpacity>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Your learning journey</Text>
            <Text style={[styles.body, { color: colors.textSecondary, marginTop: 10 }]}>This journey is for the Learn the basics path. You can change your learning preference in your profile.</Text>
            <TouchableOpacity accessibilityRole="button" onPress={() => router.replace('/(tabs)/profile')}><Text style={[styles.linkText, { color: colors.accent }]}>Open profile settings →</Text></TouchableOpacity>
          </View>
        )}
      </SafeAreaView>
    );
  }

  if (showWelcome) {
    return (
      <Animated.View style={[styles.welcome, { opacity: welcomeOpacity }]}>
        <LinearGradient colors={isDark ? ['#063127', '#0B5C3F', '#031B15'] : ['#F5FBF7', '#D6EEE1', '#F5FAF7']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        <View pointerEvents="none" style={[styles.welcomeGlowTop, !isDark && styles.welcomeGlowLight]} /><View pointerEvents="none" style={[styles.welcomeGlowBottom, !isDark && styles.welcomeGlowLight]} />
        <SafeAreaView style={styles.welcomeSafe} edges={['top', 'bottom']}>
          <TouchableOpacity onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Go back" style={[styles.welcomeBack, !isDark && styles.welcomeBackLight]}><Ionicons name="arrow-back" size={21} color={isDark ? '#FFFFFF' : '#0B5C3F'} /></TouchableOpacity>
          <View style={styles.welcomeCard}>
          <Animated.View style={[styles.welcomeIcon, !isDark && styles.welcomeIconLight, { transform: [{ translateY: float.interpolate({ inputRange: [0, 1], outputRange: [0, -12] }) }] }]}><Ionicons name="sparkles-outline" size={38} color={isDark ? '#D6EBDC' : '#0B5C3F'} /></Animated.View>
          <Text style={[styles.welcomeEyebrow, !isDark && styles.welcomeEyebrowLight]}>YOUR JOURNEY</Text>
          <Text accessibilityRole="header" style={[styles.welcomeTitle, !isDark && styles.welcomeTitleLight]}>A little at a time.</Text>
          <Text style={[styles.welcomeCopy, !isDark && styles.welcomeCopyLight]}>Welcome. Take each step at your own pace.</Text>
          <TouchableOpacity onPress={enterJourney} disabled={transitioning} accessibilityRole="button" accessibilityState={{ disabled: transitioning }} style={[styles.welcomeSkip, !isDark && styles.welcomeSkipLight]}><Text style={styles.welcomeSkipText}>Continue</Text><Ionicons name="arrow-forward" size={16} color="#FFFFFF" /></TouchableOpacity>
          </View>
        </SafeAreaView>
      </Animated.View>
    );
  }

  if (faithPhase === 'intro') {
    return (
      <View style={styles.welcome}>
        <LinearGradient colors={isDark ? ['#063127', '#0B5C3F', '#031B15'] : ['#F5FBF7', '#D6EEE1', '#F5FAF7']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        <View pointerEvents="none" style={[styles.welcomeGlowTop, !isDark && styles.welcomeGlowLight]} /><View pointerEvents="none" style={[styles.welcomeGlowBottom, !isDark && styles.welcomeGlowLight]} />
        <SafeAreaView style={styles.welcomeSafe} edges={['top', 'bottom']}>
          <TouchableOpacity onPress={() => setFaithPhase(null)} accessibilityRole="button" accessibilityLabel="Back to journey map" style={[styles.welcomeBack, !isDark && styles.welcomeBackLight]}><Ionicons name="arrow-back" size={21} color={isDark ? '#FFFFFF' : '#0B5C3F'} /></TouchableOpacity>
          <View style={styles.welcomeCard}>
            <View style={[styles.welcomeIcon, !isDark && styles.welcomeIconLight]}><Ionicons name="sparkles-outline" size={38} color={isDark ? '#D6EBDC' : '#0B5C3F'} /></View>
            <Text style={[styles.welcomeEyebrow, !isDark && styles.welcomeEyebrowLight]}>FIRST STOP · YOUR JOURNEY</Text>
            <Text accessibilityRole="header" style={[styles.welcomeTitle, !isDark && styles.welcomeTitleLight]}>Foundations of faith</Text>
            <Text style={[styles.welcomeCopy, !isDark && styles.welcomeCopyLight]}>Begin with the oneness of Allah and the meaning of the shahadah. One step at a time.</Text>
            <TouchableOpacity onPress={() => setFaithPhase('lesson')} accessibilityRole="button" style={[styles.welcomeSkip, !isDark && styles.welcomeSkipLight]}><Text style={styles.welcomeSkipText}>Let’s begin</Text><Ionicons name="arrow-forward" size={16} color="#FFFFFF" /></TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  if (faithPhase === 'lesson') {
    const done = completed.includes('belief');
    return (
      <View style={styles.welcome}>
      <LinearGradient colors={isDark ? ['#063127', '#0B5C3F', '#031B15'] : ['#F5FBF7', '#D6EEE1', '#F5FAF7']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View pointerEvents="none" style={[styles.welcomeGlowTop, !isDark && styles.welcomeGlowLight]} /><View pointerEvents="none" style={[styles.welcomeGlowBottom, !isDark && styles.welcomeGlowLight]} />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <ScrollView contentContainerStyle={[styles.content, styles.lessonContent]}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => setFaithPhase('intro')} accessibilityRole="button" accessibilityLabel="Back to faith introduction" style={[styles.back, { backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(11,92,63,0.09)', borderColor: 'transparent' }]}><Ionicons name="arrow-back" size={20} color={isDark ? '#FFFFFF' : '#0B5C3F'} /></TouchableOpacity>
            <Text style={[styles.headerTitle, { color: isDark ? '#FFFFFF' : '#123D2D' }]}>Foundations of faith</Text><View style={styles.headerSpacer} />
          </View>
          <FaithGuide welcomeStyle />
          {error && <View><Text accessibilityRole="alert" style={[styles.notice, { color: colors.negative }]}>{error}</Text><TouchableOpacity onPress={retry} accessibilityRole="button" style={styles.retry}><Text style={[styles.linkText, { color: colors.accent }]}>Try again</Text></TouchableOpacity></View>}
          {offline && <Text style={[styles.notice, { color: colors.textSecondary }]}>Waiting to sync. Keep the app open until connected.</Text>}
          <TouchableOpacity disabled={!ready} onPress={() => toggle('belief')} accessibilityRole="button" accessibilityState={{ disabled: !ready }} style={[styles.done, { backgroundColor: isDark ? 'rgba(255,255,255,0.15)' : 'rgba(11,92,63,0.09)', opacity: ready ? 1 : 0.5 }]}><Ionicons name={done ? 'checkmark-circle' : 'checkmark-circle-outline'} size={18} color={isDark ? '#D6EBDC' : '#0B5C3F'} /><Text style={[styles.doneText, { color: isDark ? '#D6EBDC' : '#0B5C3F' }]}>{done ? 'Marked as explored · undo' : 'Mark as explored'}</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => setFaithPhase(null)} accessibilityRole="button" style={styles.mapReturn}><Text style={[styles.linkText, { color: isDark ? '#D6EBDC' : '#0B5C3F' }]}>Return to journey map</Text><Ionicons name="arrow-forward" size={16} color={isDark ? '#D6EBDC' : '#0B5C3F'} /></TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
      </View>
    );
  }

  if (otherTopic && otherPhase) {
    const done = completed.includes(otherTopic.id);
    const foreground = isDark ? '#D6EBDC' : '#0B5C3F';
    return (
      <View style={styles.welcome}>
        <LinearGradient colors={isDark ? ['#063127', '#0B5C3F', '#031B15'] : ['#F5FBF7', '#D6EEE1', '#F5FAF7']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        <View pointerEvents="none" style={[styles.welcomeGlowTop, !isDark && styles.welcomeGlowLight]} /><View pointerEvents="none" style={[styles.welcomeGlowBottom, !isDark && styles.welcomeGlowLight]} />
        {otherPhase === 'intro' ? <SafeAreaView style={styles.welcomeSafe} edges={['top', 'bottom']}>
          <TouchableOpacity onPress={() => { setOtherPhase(null); setOtherTopic(null); }} accessibilityRole="button" accessibilityLabel="Back to journey map" style={[styles.welcomeBack, !isDark && styles.welcomeBackLight]}><Ionicons name="arrow-back" size={21} color={isDark ? '#FFFFFF' : '#0B5C3F'} /></TouchableOpacity>
          <View style={styles.welcomeCard}>
            <View style={[styles.welcomeIcon, !isDark && styles.welcomeIconLight]}><Ionicons name={otherTopic.icon} size={38} color={foreground} /></View>
            <Text style={[styles.welcomeEyebrow, !isDark && styles.welcomeEyebrowLight]}>YOUR JOURNEY</Text>
            <Text accessibilityRole="header" style={[styles.welcomeTitle, !isDark && styles.welcomeTitleLight]}>{otherTopic.title}</Text>
            <Text style={[styles.welcomeCopy, !isDark && styles.welcomeCopyLight]}>{otherTopic.introduction}</Text>
            <TouchableOpacity onPress={() => setOtherPhase('lesson')} accessibilityRole="button" style={[styles.welcomeSkip, !isDark && styles.welcomeSkipLight]}><Text style={styles.welcomeSkipText}>Let’s begin</Text><Ionicons name="arrow-forward" size={16} color="#FFFFFF" /></TouchableOpacity>
          </View>
        </SafeAreaView> : <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
          <ScrollView contentContainerStyle={[styles.content, styles.lessonContent]}>
            <View style={styles.header}>
              <TouchableOpacity onPress={() => setOtherPhase('intro')} accessibilityRole="button" accessibilityLabel="Back to introduction" style={[styles.back, { backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(11,92,63,0.09)', borderColor: 'transparent' }]}><Ionicons name="arrow-back" size={20} color={isDark ? '#FFFFFF' : '#0B5C3F'} /></TouchableOpacity>
              <Text style={[styles.headerTitle, { color: isDark ? '#FFFFFF' : '#123D2D' }]}>{otherTopic.title}</Text><View style={styles.headerSpacer} />
            </View>
            <JourneyGuide key={otherTopic.id} topic={otherTopic} index={otherStep} setIndex={setOtherStep} />
            {error && <View><Text accessibilityRole="alert" style={[styles.notice, { color: colors.negative }]}>{error}</Text><TouchableOpacity onPress={retry} accessibilityRole="button" style={styles.retry}><Text style={[styles.linkText, { color: foreground }]}>Try again</Text></TouchableOpacity></View>}
            {offline && <Text style={[styles.notice, { color: foreground }]}>Waiting to sync. Keep the app open until connected.</Text>}
            <TouchableOpacity disabled={!ready} onPress={() => toggle(otherTopic.id)} accessibilityRole="button" accessibilityState={{ disabled: !ready }} style={[styles.done, { backgroundColor: isDark ? 'rgba(255,255,255,0.15)' : 'rgba(11,92,63,0.09)', opacity: ready ? 1 : 0.5 }]}><Ionicons name={done ? 'checkmark-circle' : 'checkmark-circle-outline'} size={18} color={foreground} /><Text style={[styles.doneText, { color: foreground }]}>{done ? 'Marked as explored · undo' : 'Mark as explored'}</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => { setOtherPhase(null); setOtherTopic(null); }} accessibilityRole="button" style={styles.mapReturn}><Text style={[styles.linkText, { color: foreground }]}>Return to journey map</Text><Ionicons name="arrow-forward" size={16} color={foreground} /></TouchableOpacity>
          </ScrollView>
        </SafeAreaView>}
      </View>
    );
  }

  return (
    <Animated.View style={[styles.safe, { backgroundColor: colors.background, opacity: pageEntrance, transform: [{ translateY: pageEntrance.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }]}>
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Go back" style={[styles.back, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Start here</Text>
          <View style={styles.headerSpacer} />
        </View>

        <LinearGradient colors={colors.heroGradient as [string, string, string]} style={styles.hero}>
          <Ionicons name="sparkles-outline" size={25} color="#D6EBDC" />
          <Text style={styles.eyebrow}>YOUR JOURNEY</Text>
          <Text style={styles.heroTitle}>Your journey starts here.</Text>
          <Text style={styles.heroCopy}>Welcome. Take each step at your own pace, and return whenever you need.</Text>
          <View style={styles.heroProgressRow}><Text style={styles.heroProgressText}>YOUR JOURNEY</Text><Text style={styles.heroProgressText}>{ready ? `${exploredCount} / ${startTopics.length}` : '...'}</Text></View>
          <View style={styles.progressTrack} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: startTopics.length, now: ready ? exploredCount : 0 }}><View style={[styles.progressFill, { width: `${ready ? (exploredCount / startTopics.length) * 100 : 0}%` }]} /></View>
          <Text style={styles.progressCaption}>Every step counts. There is no required order.</Text>
        </LinearGradient>

        {error && <View><Text accessibilityRole="alert" style={[styles.notice, { color: colors.negative }]}>{error}</Text><TouchableOpacity onPress={retry} accessibilityRole="button" style={styles.retry}><Text style={[styles.linkText, { color: colors.accent }]}>Try again</Text></TouchableOpacity></View>}
        {offline && <Text style={[styles.notice, { color: colors.textSecondary }]}>Waiting to sync. Keep the app open until connected.</Text>}
        {!ready && !error && <ActivityIndicator style={styles.loading} color={colors.accent} />}

        {ready && nextTopic && (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`Explore suggested topic: ${nextTopic.title}`}
            style={[styles.nextCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => openTopic(nextTopic.id)}
          >
            <View style={[styles.icon, { backgroundColor: colors.accentTint }]}><Ionicons name={nextTopic.icon} size={21} color={colors.accent} /></View>
            <View style={styles.flex}>
              <Text style={[styles.cardEyebrow, { color: colors.accent }]}>{exploredCount === 0 ? 'A GENTLE PLACE TO BEGIN' : 'CONTINUE YOUR JOURNEY'}</Text>
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{nextTopic.title}</Text>
              <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>{nextTopic.subtitle}</Text>
              <Text style={[styles.nextAction, { color: colors.accent }]}>Begin this step  →</Text>
            </View>
            <Ionicons name="arrow-forward" size={19} color={colors.accent} />
          </TouchableOpacity>
        )}
        {ready && !nextTopic && <Text style={[styles.notice, { color: colors.accent }]}>You’ve explored all the topics. You can revisit them any time.</Text>}

        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Your journey map</Text>
        <Text style={[styles.sectionCopy, { color: colors.textSecondary }]}>A path to explore at your own pace. Choose any stop.</Text>

        {startTopics.map((topic, index) => {
          const done = completed.includes(topic.id);
          return (
            <View key={topic.id} style={styles.mapStop}>
              <View pointerEvents="none" style={styles.mapRail}>{index < startTopics.length - 1 && <View style={[styles.mapLine, { backgroundColor: colors.border }]} />}<View style={[styles.mapDot, { backgroundColor: done ? colors.accent : colors.accentTint, borderColor: colors.accent }]}>{done ? <Ionicons name="checkmark" size={15} color={colors.accentOn} /> : <Text style={[styles.mapDotText, { color: colors.accent }]}>{index + 1}</Text>}</View></View>
              <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <TouchableOpacity accessibilityRole="button" onPress={() => openTopic(topic.id)} style={styles.cardHeader}>
                <View style={[styles.journeyNumber, { backgroundColor: colors.accentTint }]}><Ionicons name={topic.icon} size={20} color={colors.accent} /></View>
                <View style={styles.flex}>
                  <Text style={[styles.cardEyebrow, { color: done ? colors.accent : colors.textTertiary }]}>{done ? 'EXPLORED' : nextTopic?.id === topic.id && ready ? 'SUGGESTED NEXT' : 'EXPLORE WHEN READY'}</Text>
                  <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{topic.title}</Text>
                  <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>{topic.subtitle}</Text>
                </View>
                <Ionicons name="arrow-forward" size={19} color={colors.textSecondary} />
              </TouchableOpacity>
              </View>
            </View>
          );
        })}
        <TouchableOpacity accessibilityRole="button" onPress={() => router.push('/(tabs)/chat')} style={[styles.helpCard, { backgroundColor: colors.accentTint }]}>
          <Ionicons name="chatbubble-ellipses-outline" size={22} color={colors.accent} />
          <View style={styles.flex}><Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Have a question?</Text><Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>Explore it with the Rihla Guide.</Text></View>
          <Ionicons name="arrow-forward" size={18} color={colors.accent} />
        </TouchableOpacity>
        <Text style={[styles.footer, { color: colors.textTertiary }]}>You can revisit any topic whenever you like.</Text>
      </ScrollView>
    </SafeAreaView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 }, content: { padding: 18, paddingBottom: 44, maxWidth: 600, width: '100%', alignSelf: 'center' },
  welcome: { flex: 1, backgroundColor: '#063127', overflow: 'hidden' },
  welcomeSafe: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  welcomeBack: { position: 'absolute', left: 24, top: 56, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  welcomeBackLight: { backgroundColor: 'rgba(11,92,63,0.09)' },
  welcomeGlowTop: { position: 'absolute', width: 420, height: 420, borderRadius: 210, backgroundColor: 'rgba(117,214,161,0.08)', top: -220, right: -150 },
  welcomeGlowBottom: { position: 'absolute', width: 360, height: 360, borderRadius: 180, backgroundColor: 'rgba(97,211,157,0.07)', bottom: -180, left: -160 },
  welcomeGlowLight: { backgroundColor: 'rgba(11,92,63,0.05)' },
  welcomeCard: { width: '100%', maxWidth: 440, padding: 22, alignItems: 'center' },
  welcomeIcon: { width: 104, height: 104, borderRadius: 36, backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center', shadowColor: '#000000', shadowOpacity: 0.28, shadowRadius: 24, shadowOffset: { width: 0, height: 16 }, elevation: 9 },
  welcomeIconLight: { backgroundColor: 'rgba(255,255,255,0.72)', borderColor: 'rgba(11,92,63,0.12)', shadowColor: '#0B5C3F', shadowOpacity: 0.15 },
  welcomeEyebrow: { color: '#A9DCC2', fontSize: 10, fontWeight: '800', letterSpacing: 2, marginTop: 24 },
  welcomeEyebrowLight: { color: '#0B5C3F' },
  welcomeTitle: { color: '#FFFFFF', fontSize: 30, fontWeight: '700', letterSpacing: -0.7, textAlign: 'center', marginTop: 10 },
  welcomeTitleLight: { color: '#123D2D' },
  welcomeCopy: { color: 'rgba(255,255,255,0.78)', fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 10 },
  welcomeCopyLight: { color: '#456B59' },
  welcomeSkip: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, minWidth: 200, paddingHorizontal: 24, paddingVertical: 16, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)', marginTop: 34 },
  welcomeSkipLight: { backgroundColor: '#0B5C3F', borderColor: '#0B5C3F' },
  welcomeSkipText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 },
  back: { width: 42, height: 42, borderWidth: 1, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 15, fontWeight: '700' }, headerSpacer: { width: 42 },
  hero: { borderRadius: 26, padding: 23 }, eyebrow: { color: '#A9DCC2', fontSize: 9, fontWeight: '800', letterSpacing: 1.5, marginTop: 17 },
  heroTitle: { color: '#fff', fontSize: 28, fontWeight: '700', letterSpacing: -0.8, marginTop: 7 },
  heroCopy: { color: 'rgba(255,255,255,0.78)', fontSize: 13, lineHeight: 20, marginTop: 8 },
  heroProgressRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 24 },
  heroProgressText: { color: '#fff', fontSize: 10, fontWeight: '700', letterSpacing: 0.7 },
  progressTrack: { height: 6, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.22)', overflow: 'hidden', marginTop: 9 },
  progressFill: { height: 6, borderRadius: 4, backgroundColor: '#BDEBD2' },
  progressCaption: { color: 'rgba(255,255,255,0.76)', fontSize: 11, lineHeight: 16, marginTop: 9 },
  sectionTitle: { fontSize: 20, fontWeight: '700', marginTop: 27 }, sectionCopy: { fontSize: 12, marginTop: 5, marginBottom: 14 },
  lessonIntro: { fontSize: 13, lineHeight: 20, marginBottom: 10 },
  lessonContent: { flexGrow: 1 },
  mapReturn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 16, marginTop: 5 },
  mapStop: { flexDirection: 'row', alignItems: 'stretch' },
  mapRail: { width: 36, alignItems: 'center', position: 'relative' },
  mapLine: { position: 'absolute', width: 2, top: 23, bottom: -23 },
  mapDot: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, justifyContent: 'center', alignItems: 'center', marginTop: 24 },
  mapDotText: { fontSize: 11, fontWeight: '700' },
  nextCard: { flexDirection: 'row', alignItems: 'center', gap: 13, borderWidth: 1, borderRadius: 20, padding: 15, marginTop: 18 },
  nextAction: { fontSize: 11, fontWeight: '700', marginTop: 8 },
  retry: { alignSelf: 'flex-start', paddingVertical: 8 },
  card: { flex: 1, minWidth: 0, borderWidth: 1, borderRadius: 20, marginBottom: 10, overflow: 'hidden' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 13, padding: 15 },
  journeyNumber: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  journeyNumberText: { fontSize: 16, fontWeight: '700' },
  helpCard: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 20, padding: 16, marginTop: 14 },
  icon: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center' }, flex: { flex: 1 },
  cardEyebrow: { fontSize: 9, fontWeight: '700', letterSpacing: 0.8 }, cardTitle: { fontSize: 15, fontWeight: '700', marginTop: 3 }, cardSubtitle: { fontSize: 11, marginTop: 3 },
  details: { borderTopWidth: 1, padding: 16 }, body: { fontSize: 13, lineHeight: 20, marginBottom: 14 },
  stepRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 12 }, stepNumber: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  stepNumberText: { fontSize: 11, fontWeight: '700' }, stepText: { fontSize: 13, lineHeight: 20, flex: 1 },
  note: { padding: 12, borderRadius: 12, fontSize: 12, lineHeight: 18, marginVertical: 8 }, sourceLabel: { fontSize: 9, fontWeight: '800', letterSpacing: 1, marginTop: 14, marginBottom: 5 },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 7 }, linkText: { fontSize: 13, fontWeight: '700' }, sourceText: { fontSize: 12, flexShrink: 1 },
  done: { borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 13, marginTop: 15 }, doneText: { fontSize: 12, fontWeight: '700' },
  notice: { fontSize: 12, lineHeight: 18, marginTop: 12 }, loading: { marginTop: 12 }, footer: { textAlign: 'center', fontSize: 11, marginTop: 18 },
});
