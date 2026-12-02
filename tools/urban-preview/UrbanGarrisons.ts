// One shared template: both exporters and the static native fixture use these
// exact rules. No mounted/bunker weapons, economic bonus, or mixed interior combat.
export const civilianGarrisonRules = `^URBAN-CIVILIAN-GARRISON:
\tGarrisonable:
\t\tTypes: UrbanCivilian
\t\tMaxWeight: 6
\t\tLoadedCondition: urban-occupied
\t\tOwnerChangedAffectsGarrisoners: false
\t\tEjectOnDeath: false
\t\tLoadRange: 2c0
\t\tRetryBlockedUnload: true
\tAttackOpenTopped:
\t\tArmaments: primary, secondary
\t\tPortOffsets: 0,0,512
\t\tRequiresCondition: urban-occupied
\tAutoTarget:
\t\tInitialStance: Defend
\t\tInitialStanceAI: Defend
\t\tRequiresCondition: urban-occupied
\tRevealsShroud:
\t\tRange: 5c0
\t\tRequiresCondition: urban-occupied
\tWithIdleOverlay@URBAN-FLAG:
\t\tImage: ctflag
\t\tSequence: idle
\t\tPalette: player
\t\tIsPlayerPalette: true
\t\tOffset: 0,724,0
\t\tRequiresCondition: urban-occupied
`;
// Explicit provisional neighborhood economy: only tagged, map-placed civilian
// buildings with >=50% health qualify. Base bank income remains $25; bonus <=$25.
export const bankNeighborhoodRules = '\t\tNeighborhoodRadius: 6c0\n\t\tIncomePerNeighbor: 1\n\t\tMaxNeighborhoodBonus: 25\n';
export const civilianGarrisonInheritance = '\tInherits@URBAN-GARRISON: ^URBAN-CIVILIAN-GARRISON\n';
// Small supplementary recruitment weights: retain the normal army mix. Only
// map-local urban units can be commandeered for civilian occupation.
export const civilianBotRules = `\tLoadGarrisonerBotModuleCA@URBAN:
\t\tIncludeNeutralWorldOwner: true
\t\tUseUrbanIncomeBuildings: true
\t\tMaxPathChecksPerScan: 2
\t\tUrbanSearchRange: 16c0
\t\tGarrisonerUnit: urban.infantry.rifle, urban.infantry.flame, urban.infantry.rocket
\t\tPassengersPerScan: 2
` + ['easy', 'normal', 'hard', 'naval', 'brutal-vhard'].map(level =>
  `\tUnitBuilderBotModuleCA@${level}:\n\t\tUnitsToBuild:\n\t\t\turban.infantry.rifle: 8\n\t\t\turban.infantry.flame: 2\n\t\t\turban.infantry.rocket: 5\n`).join('');
export const civilianGarrisoner = '\tGarrisoner:\n\t\tGarrisonType: UrbanCivilian\n';
