import { IslandArt as SharedIslandArt, type IslandArtProps } from '@algorithmics/lantern-art';
import { Avatar, type ExplorerKind } from '../student/Avatar';

export { FriendArt, LanternMark, PlaceFriend, Tree, IslandBackdrop } from '@algorithmics/lantern-art';
export type { Friend, Pose, Island } from '@algorithmics/lantern-art';

/** The application owns the learner identity; shared masters know no account or course. */
export function IslandArt({ kind = 'human', ...props }: Omit<IslandArtProps, 'explorer'> & { kind?: ExplorerKind }) {
  return <SharedIslandArt {...props} explorer={<g data-existing-avatar={kind}><Avatar value={{ kind }} size={200} decorative bare/></g>}/>;
}
