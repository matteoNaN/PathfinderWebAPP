import { useCombatStore } from '../../stores/combatStore';
import EntityMesh from './EntityMesh';

export default function EntitiesLayer() {
  const entities = useCombatStore((s) => s.entities);
  const selectedEntityId = useCombatStore((s) => s.selectedEntityId);

  const entityArray = Array.from(entities.values());

  return (
    <>
      {entityArray.map((entity) => (
        <EntityMesh
          key={entity.id}
          entity={entity}
          isSelected={entity.id === selectedEntityId}
        />
      ))}
    </>
  );
}
