"""English Urban UI copy; native state/button checks live in UrbanOccupationProbe."""
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]


class UrbanEnglishUiTests(unittest.TestCase):
    def test_building_details_cover_all_states_in_english(self):
        text = (ROOT / 'OpenRA.Mods.CA/Traits/UrbanBuildingDetails.cs').read_text()
        for label in ['"House"', 'Type:', 'Owner:', 'Garrison:', 'Attackers:',
                      'Contested:', 'Status: Empty', 'Status: Occupied', 'Income:',
                      '(paused)', 'Nearby:', 'intact civilian buildings',
                      'Cannot be garrisoned', 'Garrison can fire from this building']:
            self.assertIn(label, text)
        for old in ['Wohnhaus', 'Typ:', 'Besitzer', 'Besatzung', 'Angreifer',
                    'Umkaempft', 'Einnahmen', 'pausiert', 'Umfeld', 'Zivilgebaeude',
                    'Nicht besetzbar', 'Feuer nach aussen']:
            self.assertNotIn(old, text)

    def test_capability_labels_are_only_shown_when_applicable(self):
        text = (ROOT / 'OpenRA.Mods.CA/Traits/UrbanBuildingDetails.cs').read_text()
        for removed in ['No income', 'Does not fire outside', 'Fires outside:']:
            self.assertNotIn(removed, text)
        self.assertIn('if (currentIncome > 0)', text)
        self.assertIn('if (self.TraitOrDefault<AttackOpenTopped>() != null)', text)

    def test_both_evacuation_buttons_are_english(self):
        text = (ROOT / 'OpenRA.Mods.CA/Widgets/Logic/Ingame/SelectionTooltipLogic.cs').read_text()
        self.assertIn('"Evacuate Garrison" : "Evacuate Own Troops"', text)
        self.assertNotIn('raeumen', text)
        self.assertNotIn('Besatzung', text)

    def test_development_lab_uses_the_same_english_building_names(self):
        text = (ROOT / 'tools/urban-preview/NativeMap.ts').read_text()
        self.assertIn("'building-names.json'", text)
        self.assertIn('buildingNames[stamp.asset]', text)
        for old in ['Oelfoerderanlage', 'Raffinerie', 'Dorfgebaeude', 'Stadtgebaeude']:
            self.assertNotIn(old, text)
