/**
 * Satış kartı görünümü — SADECE PROP ALIR, veri çekmez.
 *
 *   attrs: { productId, variant }          (JSON'da saklanan referans)
 *   data:  ProductCardBlock::previewData() (sunucunun hazırladığı veri)
 *
 * Editör çekirdeğinden bağımsız derlenir (vite.site-blocks.config.js) ve
 * çalışma anında window.StkBlockEditor.registerView ile kaydedilir.
 */
export function ProductCardView({ attrs, data }) {
  const variant = attrs.variant === "wide" ? "wide" : "compact";
  const product = data?.product;

  if (!product) {
    return (
      <div className="stk-product-card" data-variant={variant} data-empty="">
        <div className="stk-product-card__body">
          <p className="stk-product-card__eyebrow">Satış kartı</p>
          <p className="stk-product-card__hint">
            Sağdaki “Blok” panelinden bir ürün seçin.
          </p>
        </div>
      </div>
    );
  }

  return (
    <article
      className="stk-product-card"
      data-variant={variant}
      data-product-id={product.id}
    >
      {product.image ? (
        <img
          className="stk-product-card__image"
          src={product.image}
          alt={product.name}
          loading="lazy"
        />
      ) : null}
      <div className="stk-product-card__body">
        <p className="stk-product-card__eyebrow">Öne çıkan ürün</p>
        <h3 className="stk-product-card__title">{product.name}</h3>
        {product.description ? (
          <p className="stk-product-card__text">{product.description}</p>
        ) : null}
        <div className="stk-product-card__footer">
          <span className="stk-product-card__price">{product.price}</span>
          <a
            className="stk-product-card__cta"
            href={product.url}
            tabIndex={-1}
            onClick={(event) => event.preventDefault()}
          >
            İncele
          </a>
        </div>
      </div>
    </article>
  );
}
