import { useCombatStore } from '../../stores/combatStore';
import SpellAreaMesh from './SpellAreaMesh';

export default function SpellAreasLayer() {
  const spellAreas = useCombatStore((s) => s.spellAreas);

  const areaArray = Array.from(spellAreas.values());

  return (
    <>
      {areaArray.map((area) => (
        <SpellAreaMesh key={area.id} area={area} />
      ))}
    </>
  );
}
