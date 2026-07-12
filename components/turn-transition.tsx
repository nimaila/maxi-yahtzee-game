import React, { useEffect } from "react";
import { View, Text, Modal, Pressable } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  withRepeat,
  Easing,
} from "react-native-reanimated";
import { C, GRADIENTS } from "@/constants/game-theme";

interface TurnTransitionProps {
  visible: boolean;
  playerName: string;
  playerNumber: number;
  onDone: () => void;
}

/**
 * Turn-handoff gate shown between turns in a pass-the-phone multiplayer game.
 *
 * Unlike the old auto-dismissing "Next up" toast, this waits for the incoming
 * player to tap — matching the active-first-roll flow: pass the device, tap
 * when ready, then make your own first roll.
 *
 * Theme: Maxi Elite (deep violet bg, royal purple primary, gold accent).
 */
export function TurnTransition({
  visible,
  playerName,
  playerNumber,
  onDone,
}: TurnTransitionProps) {
  const cardOpacity = useSharedValue(0);
  const cardTranslate = useSharedValue(20);
  const badgeScale = useSharedValue(0.6);
  const hintOpacity = useSharedValue(0.5);

  useEffect(() => {
    if (visible) {
      cardOpacity.value = withSequence(
        withTiming(0, { duration: 0 }),
        withTiming(1, { duration: 280, easing: Easing.out(Easing.cubic) }),
      );
      cardTranslate.value = withSequence(
        withTiming(20, { duration: 0 }),
        withTiming(0, { duration: 320, easing: Easing.out(Easing.cubic) }),
      );
      badgeScale.value = withSequence(
        withTiming(0.6, { duration: 0 }),
        withTiming(1, { duration: 360, easing: Easing.out(Easing.elastic(1.1)) }),
      );
      hintOpacity.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 700, easing: Easing.inOut(Easing.quad) }),
          withTiming(0.5, { duration: 700, easing: Easing.inOut(Easing.quad) }),
        ),
        -1,
      );
    }
  }, [visible]);

  const cardAnimatedStyle = useAnimatedStyle(() => ({
    opacity: cardOpacity.value,
    transform: [{ translateY: cardTranslate.value }],
  }));

  const badgeAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: badgeScale.value }],
  }));

  const hintAnimatedStyle = useAnimatedStyle(() => ({
    opacity: hintOpacity.value,
  }));

  const handleTap = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onDone();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDone}>
      <Pressable
        onPress={handleTap}
        style={{
          flex: 1,
          backgroundColor: "rgba(10, 4, 24, 0.82)",
          justifyContent: "center",
          alignItems: "center",
          paddingHorizontal: 32,
        }}
      >
        <Animated.View style={[cardAnimatedStyle, { width: "100%", maxWidth: 340 }]}>
          <LinearGradient
            colors={GRADIENTS.bg}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              borderRadius: 20,
              borderWidth: 1.5,
              borderColor: C.purpleBorder,
              paddingVertical: 36,
              paddingHorizontal: 28,
              alignItems: "center",
              shadowColor: C.purple,
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: 0.6,
              shadowRadius: 24,
              elevation: 14,
            }}
          >
            <Text
              style={{
                fontSize: 12,
                fontWeight: "700",
                color: C.gold,
                letterSpacing: 3,
                marginBottom: 14,
              }}
            >
              PASS THE DEVICE TO
            </Text>

            <Animated.View
              style={[
                badgeAnimatedStyle,
                {
                  width: 64,
                  height: 64,
                  borderRadius: 32,
                  backgroundColor: C.purpleDim,
                  borderWidth: 2,
                  borderColor: C.gold,
                  justifyContent: "center",
                  alignItems: "center",
                  marginBottom: 16,
                  shadowColor: C.gold,
                  shadowOffset: { width: 0, height: 0 },
                  shadowOpacity: 0.55,
                  shadowRadius: 12,
                  elevation: 8,
                },
              ]}
            >
              <Text style={{ fontSize: 22, fontWeight: "900", color: C.gold }}>
                P{playerNumber}
              </Text>
            </Animated.View>

            <Text
              style={{
                fontSize: 24,
                fontWeight: "800",
                color: C.textPrimary,
                textAlign: "center",
                letterSpacing: 0.5,
              }}
              numberOfLines={2}
            >
              {playerName}
            </Text>

            <View
              style={{
                marginTop: 22,
                borderRadius: 12,
                borderWidth: 1.5,
                borderColor: C.purple,
                backgroundColor: C.purpleDim,
                paddingVertical: 12,
                paddingHorizontal: 28,
              }}
            >
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "800",
                  color: C.textPrimary,
                  letterSpacing: 2,
                  textAlign: "center",
                }}
                numberOfLines={1}
              >
                TAP TO START
              </Text>
            </View>

            <Animated.Text
              style={[
                hintAnimatedStyle,
                {
                  fontSize: 11,
                  color: C.textSecondary,
                  marginTop: 12,
                  letterSpacing: 1,
                },
              ]}
            >
              then roll your dice 🎲
            </Animated.Text>
          </LinearGradient>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}
