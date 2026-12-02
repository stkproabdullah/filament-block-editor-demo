/**
 * Filament alanı ↔ editör iframe'i köprüsü (Alpine bileşeni, x-load ile).
 *
 *   iframe → alan : { type: "ready" }            → alan "init" gönderir
 *                   { type: "change", value }    → state güncellenir
 *   alan → iframe : { type: "init", value, blocks, readOnly, theme }
 *                   { type: "setValue", value }  (state dışarıdan değişirse)
 *                   { type: "theme", theme }     (Filament karanlık mod)
 *
 * Mesajlar yalnızca aynı origin'den ve bu alanın iframe'inden kabul edilir.
 */

/** Alpine/Livewire reaktif Proxy'si postMessage ile kopyalanamaz: düz JSON. */
function plain(value) {
  return value === undefined || value === null
    ? null
    : JSON.parse(JSON.stringify(value));
}

/**
 * Karşılaştırma için kanonik biçim: anahtarlar sıralı (MySQL json sütunu
 * anahtar sırasını değiştirir) ve PHP'nin {} → [] dönüşümü yok sayılır.
 */
function canonical(value) {
  const walk = (inner, key) => {
    if (Array.isArray(inner)) {
      return inner.length === 0 && key === "attrs" ? {} : inner.map((v) => walk(v));
    }
    if (inner && typeof inner === "object") {
      return Object.fromEntries(
        Object.keys(inner)
          .sort()
          .map((k) => [k, walk(inner[k], k)]),
      );
    }
    return inner;
  };
  return JSON.stringify(walk(plain(value)));
}

export default function stkBlockEditorField({ state, blocks, readOnly }) {
  return {
    state,
    lastSynced: null,

    init() {
      this.lastSynced = canonical(this.state);

      this.onMessage = (event) => {
        const frame = this.$refs.frame;
        if (event.origin !== window.location.origin) return;
        if (!frame || event.source !== frame.contentWindow) return;
        const data = event.data;
        if (!data || data.source !== "stk-block-editor") return;

        if (data.type === "ready") {
          this.send({
            type: "init",
            value: plain(this.state),
            blocks,
            readOnly,
            theme: this.theme(),
          });
        } else if (data.type === "change") {
          this.lastSynced = canonical(data.value);
          this.state = data.value;
        }
      };
      window.addEventListener("message", this.onMessage);

      // Filament karanlık mod: <html class="dark">.
      this.themeObserver = new MutationObserver(() =>
        this.send({ type: "theme", theme: this.theme() }),
      );
      this.themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class"],
      });

      // State Livewire tarafında değişirse (ör. form sıfırlama) editöre ilet.
      this.$watch("state", (value) => {
        const next = canonical(value);
        if (next === this.lastSynced) return;
        this.lastSynced = next;
        this.send({ type: "setValue", value: plain(value) });
      });
    },

    destroy() {
      window.removeEventListener("message", this.onMessage);
      this.themeObserver?.disconnect();
    },

    theme() {
      return document.documentElement.classList.contains("dark")
        ? "dark"
        : "light";
    },

    send(message) {
      this.$refs.frame?.contentWindow?.postMessage(
        { source: "stk-block-editor-host", ...message },
        window.location.origin,
      );
    },
  };
}
