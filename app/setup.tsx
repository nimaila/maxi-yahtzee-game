import { C, GRADIENTS } from "@/constants/game-theme";
import { ScrollView, Text, View, Pressable, TextInput } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { ScreenContainer } from "@/components/screen-container";
import { useGame } from "@/lib/game-context";
import { useRouter } from "expo-router";
import { useState } from "react";
import * as Haptics from "expo-haptics";

// ── Reusable chip-row selector ───────────────────────────────────────────────
type Accent = "purple" | "gold";

const ACCENTS: Record<Accent, { color: string; border: string; gradient: readonly [string, string] }> = {
  purple: { color: C.purple, border: C.purpleBorder, gradient: GRADIENTS.purpleBtn },
  gold: { color: C.gold, border: C.goldBorder, gradient: GRADIENTS.goldBtn },
};

function ChipRow({
  values,
  selected,
  onSelect,
  accent,
}: {
  values: number[];
  selected: number;
  onSelect: (val: number) => void;
  accent: Accent;
}) {
  const a = ACCENTS[accent];
  return (
    <View style={{ flexDirection: "row", gap: 8 }}>
      {values.map((val) => {
        const isSelected = selected === val;
        return (
          <Pressable
            key={val}
            onPress={() => {
              onSelect(val);
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
            style={({ pressed }) => ({
              flex: 1,
              opacity: pressed ? 0.8 : 1,
              transform: [{ scale: pressed ? 0.97 : 1 }],
            })}
          >
            <LinearGradient
              colors={isSelected ? a.gradient : GRADIENTS.card}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                borderRadius: 10,
                borderWidth: 1,
                borderColor: isSelected ? a.color : C.separator,
                paddingVertical: 10,
                alignItems: "center",
                shadowColor: isSelected ? a.color : "transparent",
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.4,
                shadowRadius: 8,
                elevation: isSelected ? 4 : 0,
              }}
            >
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "800",
                  color: isSelected ? a.color : C.textSecondary,
                }}
              >
                {val}
              </Text>
            </LinearGradient>
          </Pressable>
        );
      })}
    </View>
  );
}

// ── Section card ─────────────────────────────────────────────────────────────
function SectionCard({
  title,
  accent,
  children,
}: {
  title: string;
  accent: Accent;
  children: React.ReactNode;
}) {
  const a = ACCENTS[accent];
  return (
    <View
      style={{
        borderRadius: 14,
        borderWidth: 1,
        borderColor: a.border,
        backgroundColor: C.bgCard,
        paddingVertical: 16,
        paddingHorizontal: 16,
        marginBottom: 16,
      }}
    >
      <Text
        style={{
          fontSize: 11,
          fontWeight: "700",
          color: a.color,
          marginBottom: 12,
          letterSpacing: 1.5,
        }}
      >
        {title}
      </Text>
      {children}
    </View>
  );
}

function RuleHeader({ label, value, caption }: { label: string; value: string; caption: string }) {
  return (
    <View style={{ marginBottom: 8 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ fontSize: 13, fontWeight: "600", color: C.textPrimary }}>{label}</Text>
        <Text style={{ fontSize: 14, fontWeight: "800", color: C.gold }}>{value}</Text>
      </View>
      <Text style={{ fontSize: 11, color: C.textSecondary, marginTop: 2 }}>{caption}</Text>
    </View>
  );
}

// ── Screen ───────────────────────────────────────────────────────────────────
export default function SetupScreen() {
  const router = useRouter();
  const gameContext = useGame();
  const [playerCount, setPlayerCount] = useState(1);
  const [playerNames, setPlayerNames] = useState(["Player 1", "Player 2", "Player 3", "Player 4"]);
  const [bonusThreshold, setBonusThreshold] = useState(75);
  const [throwsPerTurn, setThrowsPerTurn] = useState(3);
  const [diceCount, setDiceCount] = useState(6);

  const handleStartGame = async () => {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    // Blank names fall back to their default so the scoreboard never shows
    // an empty label.
    const names = playerNames
      .slice(0, playerCount)
      .map((name, i) => name.trim() || `Player ${i + 1}`);
    gameContext.startNewGame(names, {
      bonusThreshold,
      throwsPerTurn,
      diceCount,
    });
    router.push("/gameplay");
  };

  return (
    <ScreenContainer containerClassName="bg-black" className="p-0">
      <LinearGradient
        colors={GRADIENTS.bg}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 16,
            paddingBottom: 32,
          }}
        >
          {/* Title */}
          <View style={{ marginBottom: 20, alignItems: "center" }}>
            <Text
              style={{
                fontSize: 30,
                fontWeight: "900",
                color: C.gold,
                marginBottom: 6,
                letterSpacing: 2,
              }}
            >
              GAME SETUP
            </Text>
            <Text style={{ fontSize: 13, color: C.textSecondary, textAlign: "center" }}>
              Add players and tune the rules
            </Text>
          </View>

          {/* Players */}
          <SectionCard title="PLAYERS" accent="purple">
            <ChipRow
              values={[1, 2, 3, 4]}
              selected={playerCount}
              onSelect={setPlayerCount}
              accent="purple"
            />
            <View style={{ marginTop: 14, gap: 8 }}>
              {Array.from({ length: playerCount }).map((_, i) => (
                <TextInput
                  key={i}
                  value={playerNames[i]}
                  onChangeText={(text) => {
                    const newNames = [...playerNames];
                    newNames[i] = text;
                    setPlayerNames(newNames);
                  }}
                  placeholder={`Player ${i + 1}`}
                  placeholderTextColor={C.textMuted}
                  returnKeyType="done"
                  maxLength={20}
                  style={{
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: C.purpleBorder,
                    backgroundColor: C.bgCardStrong,
                    paddingVertical: 10,
                    paddingHorizontal: 12,
                    color: C.textPrimary,
                    fontWeight: "600",
                  }}
                />
              ))}
            </View>
          </SectionCard>

          {/* Rules */}
          <SectionCard title="CUSTOM RULES" accent="gold">
            <View style={{ marginBottom: 16 }}>
              <RuleHeader
                label="Bonus Threshold"
                value={`${bonusThreshold} pts`}
                caption={`Score ${bonusThreshold}+ in the upper section to earn the +50 bonus`}
              />
              <ChipRow
                values={[50, 75, 100]}
                selected={bonusThreshold}
                onSelect={setBonusThreshold}
                accent="gold"
              />
            </View>

            <View style={{ marginBottom: 16 }}>
              <RuleHeader
                label="Throws Per Turn"
                value={`${throwsPerTurn}`}
                caption="How many times you may roll each turn (classic Maxi: 3)"
              />
              <ChipRow
                values={[1, 2, 3, 4, 5]}
                selected={throwsPerTurn}
                onSelect={setThrowsPerTurn}
                accent="gold"
              />
            </View>

            <View>
              <RuleHeader
                label="Number of Dice"
                value={`${diceCount}`}
                caption="Maxi Yahtzee is played with 6 dice"
              />
              <ChipRow
                values={[1, 2, 3, 4, 5, 6]}
                selected={diceCount}
                onSelect={setDiceCount}
                accent="gold"
              />
            </View>
          </SectionCard>

          {/* Start Game Button */}
          <Pressable
            onPress={handleStartGame}
            style={({ pressed }) => ({
              opacity: pressed ? 0.85 : 1,
              transform: [{ scale: pressed ? 0.98 : 1 }],
            })}
          >
            <LinearGradient
              colors={GRADIENTS.purpleBtn}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                borderRadius: 14,
                borderWidth: 1.5,
                borderColor: C.purple,
                paddingVertical: 16,
                alignItems: "center",
                shadowColor: C.purple,
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.6,
                shadowRadius: 14,
                elevation: 10,
              }}
            >
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: "800",
                  color: C.textPrimary,
                  letterSpacing: 2,
                }}
              >
                ▶ START GAME · {playerCount} {playerCount === 1 ? "PLAYER" : "PLAYERS"}
              </Text>
            </LinearGradient>
          </Pressable>
        </ScrollView>
      </LinearGradient>
    </ScreenContainer>
  );
}
