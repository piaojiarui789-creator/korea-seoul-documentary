import {Circle, makeScene2D, Txt} from '@motion-canvas/2d';
import {createRef, waitFor} from '@motion-canvas/core';

export default makeScene2D(function* (view) {
  view.fill('#0d1725');
  const point = createRef<Circle>();
  view.add(<Circle ref={point} size={80} fill={'#e95847'} opacity={0} />);
  view.add(<Txt text={'地图 · 数据 · 故事'} fontSize={48} fill={'#f3eee3'} y={160} />);
  yield* point().opacity(1, 0.5);
  yield* point().size(240, 1.5);
  yield* waitFor(0.5);
});
