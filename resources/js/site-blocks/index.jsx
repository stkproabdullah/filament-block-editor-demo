/**
 * Uygulamanın site bileşeni görünümleri. Bu dosya editör çekirdeğinden AYRI
 * derlenir; yeni bir bileşen eklemek için çekirdeğin yeniden derlenmesi
 * gerekmez. React, editör bundle'ının paylaştığı örnekten gelir
 * (vite.site-blocks.config.js → globals: StkBlockEditor.React).
 */
import "./site-blocks.css";

import { ProductCardView } from "./product-card.jsx";

const views = {
  "stk/product-card": ProductCardView,
};

for (const [type, view] of Object.entries(views)) {
  window.StkBlockEditor.registerView(type, view);
}
