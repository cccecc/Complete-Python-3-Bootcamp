import { fade } from "@remotion/transitions/fade";
import { flip } from "@remotion/transitions/flip";
import { none } from "@remotion/transitions/none";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { pushCut } from "@remotion/transitions/push-cut";
import type { TransitionPresentation } from "@remotion/transitions";
import type { TransitionName } from "../config/edit";

// 这里只用纯 CSS/DOM 的转场，不依赖 WebGL，任何机器上渲染结果都一致。
export const presentationFor = (
  name: TransitionName,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): TransitionPresentation<any> => {
  switch (name) {
    case "fade":
      return fade();
    case "slide":
      return slide({ direction: "from-right" });
    case "wipe":
      return wipe({ direction: "from-bottom" });
    case "flip":
      return flip({ direction: "from-right" });
    case "flash":
      // 闪白硬切：踩重拍的时候用这个，比淡入淡出有劲得多。
      return pushCut({
        flashColor: "white",
        flashOpacity: 0.85,
        cutProgress: 0.5,
      });
    case "none":
    default:
      return none();
  }
};
