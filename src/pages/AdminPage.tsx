import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Clock,
  CloudUpload,
  Cpu,
  Edit3,
  IndianRupee,
  Loader2,
  PackageCheck,
  Plus,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import {
  evictCachedProductImageUrl,
  fetchVerifiedProductImage,
  ProductImage,
  resolveProductImageAsset,
  setSavedCustomProductImageUrl,
} from '../components/ProductImage.tsx';
import { applyStoreInventoryToProducts } from '../data/darkStores.ts';
import { computeDashboardKpis } from '../utils/quickCommerceOps.ts';
import { isUsableProductAssetUrl } from '../utils/productImageMatcher.ts';
import type { CategoryInfo, OrderStatus, Product, ReturnStatus } from '../types.ts';

type AdminTab = 'inventory' | 'products' | 'categories' | 'orders';

export const AdminPage: React.FC = () => {
  const {
    user,
    isAdmin,
    darkStores,
    activeStoreId,
    storeInventory,
    updateStoreStock,
    baseProducts,
    products,
    categories,
    orders,
    aiTelemetry,
    catalogueSyncedToCloud,
    syncSeedCatalogueToFirestore,
    upsertProduct,
    deleteProduct,
    upsertCategory,
    deleteCategory,
    updateOrderStatus,
    updateReturnStatus,
    loginWithGoogle,
    resetDemoData,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>('inventory');
  const [selectedInvStoreId, setSelectedInvStoreId] = useState<string>(activeStoreId);
  const [invFilterText, setInvFilterText] = useState('');
  const [invOnlyLowStock, setInvOnlyLowStock] = useState(false);

  const [filterText, setFilterText] = useState('');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showProductForm, setShowProductForm] = useState(false);

  // Product Form State
  const [pName, setPName] = useState('');
  const [pBrand, setPBrand] = useState('');
  const [pCategory, setPCategory] = useState(categories[0]?.name || 'Vegetables');
  const [pPrice, setPPrice] = useState('99');
  const [pMrp, setPMrp] = useState('120');
  const [pUnit, setPUnit] = useState('250 g');
  const [pStockCount, setPStockCount] = useState('25');
  const [pInStock, setPInStock] = useState(true);
  const [pDescription, setPDescription] = useState('');
  const [pTags, setPTags] = useState('');
  const [pHighlights, setPHighlights] = useState('');
  const [pImageUrl, setPImageUrl] = useState('');
  const [fetchingImage, setFetchingImage] = useState(false);
  const [imageFetchHint, setImageFetchHint] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Category Form State
  const [catName, setCatName] = useState('');
  const [catDescription, setCatDescription] = useState('');

  const storeScopedProducts = useMemo(
    () => applyStoreInventoryToProducts(baseProducts, storeInventory, selectedInvStoreId),
    [baseProducts, storeInventory, selectedInvStoreId],
  );

  const selectedStoreObj = useMemo(
    () => darkStores.find((s) => s.id === selectedInvStoreId) ?? darkStores[0],
    [darkStores, selectedInvStoreId],
  );

  const kpis = useMemo(
    () => computeDashboardKpis(storeScopedProducts, orders, aiTelemetry),
    [storeScopedProducts, orders, aiTelemetry],
  );

  const filteredInventory = useMemo(() => {
    const q = invFilterText.trim().toLowerCase();
    return storeScopedProducts.filter((p) => {
      if (invOnlyLowStock && p.stockCount > 6 && p.inStock) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.rackLocation || '').toLowerCase().includes(q)
      );
    });
  }, [storeScopedProducts, invFilterText, invOnlyLowStock]);

  const filteredProducts = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q),
    );
  }, [products, filterText]);

  const openNewProductForm = () => {
    setEditingProduct(null);
    setPName('');
    setPBrand('');
    setPCategory(categories[0]?.name || 'Vegetables');
    setPPrice('99');
    setPMrp('120');
    setPUnit('250 g');
    setPStockCount('25');
    setPInStock(true);
    setPDescription('');
    setPTags('');
    setPHighlights('');
    setPImageUrl('');
    setImageFetchHint(null);
    setFormError(null);
    setShowProductForm(true);
  };

  const openEditProductForm = (prod: Product) => {
    setEditingProduct(prod);
    setPName(prod.name);
    setPBrand(prod.brand);
    setPCategory(prod.category);
    setPPrice(String(prod.price));
    setPMrp(String(prod.mrp));
    setPUnit(prod.unit);
    setPStockCount(String(prod.stockCount));
    setPInStock(prod.inStock);
    setPDescription(prod.description);
    setPTags(prod.tags.join(', '));
    setPHighlights((prod.highlights ?? []).join(', '));
    const currentResolved = resolveProductImageAsset(prod).url || '';
    setPImageUrl(currentResolved);
    setImageFetchHint(null);
    setFormError(null);
    setShowProductForm(true);
  };

  const handleAutoFetchProductImage = async () => {
    if (pName.trim().length < 2) {
      setImageFetchHint('Enter a product name before fetching its image.');
      return;
    }
    setFetchingImage(true);
    setImageFetchHint(null);
    const targetId = editingProduct?.id || `preview_${pBrand}_${pName}`.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    const result = await fetchVerifiedProductImage(
      {
        id: targetId,
        name: pName.trim(),
        brand: pBrand.trim(),
        category: pCategory,
        unit: pUnit.trim(),
      },
      true,
    );
    setFetchingImage(false);
    if (result.imageUrl) {
      setPImageUrl(result.imageUrl);
      setImageFetchHint(`Verified match found (${result.source}).`);
    } else {
      setImageFetchHint('No verified external match found; a clean category placeholder will be used.');
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number(pPrice);
    const mrp = Math.max(price, Number(pMrp) || price);
    const stockCount = Math.max(0, Math.round(Number(pStockCount) || 0));

    if (pName.trim().length < 2 || pBrand.trim().length < 1 || !Number.isFinite(price) || price <= 0) {
      setFormError('Please provide a valid product name, brand, and positive price.');
      return;
    }

    const trimmedCustomUrl = pImageUrl.trim();
    if (trimmedCustomUrl && !isUsableProductAssetUrl(trimmedCustomUrl)) {
      setFormError('Please enter a valid http(s) product image URL or leave blank to auto-fetch.');
      return;
    }

    const id =
      editingProduct?.id ||
      `prod_${pName
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .slice(0, 40)}_${Date.now().toString(36)}`;

    evictCachedProductImageUrl(id);
    if (trimmedCustomUrl) {
      setSavedCustomProductImageUrl(id, trimmedCustomUrl);
    } else {
      setSavedCustomProductImageUrl(id, null);
    }

    const cleanExistingImage =
      editingProduct?.image &&
      !/\/cat_[a-z0-9_]+\.(jpg|jpeg|png|webp)(\?|$)/i.test(editingProduct.image)
        ? editingProduct.image
        : '';

    const nextProduct: Product = {
      id,
      name: pName.trim(),
      brand: pBrand.trim(),
      category: pCategory,
      price,
      mrp,
      unit: pUnit.trim() || '1 pack',
      inStock: pInStock && stockCount > 0,
      stockCount,
      rackLocation: editingProduct?.rackLocation ?? 'Aisle A1 - Rack 1',
      image:
        trimmedCustomUrl && trimmedCustomUrl.length <= 300
          ? trimmedCustomUrl
          : cleanExistingImage,
      ...(trimmedCustomUrl ? { imageUrl: trimmedCustomUrl } : {}),
      description: pDescription.trim() || `${pBrand.trim()} ${pName.trim()} (${pUnit.trim()}).`,
      tags: pTags
        .split(',')
        .map((t) => t.trim().slice(0, 64))
        .filter(Boolean)
        .slice(0, 12),
      highlights: pHighlights
        .split(',')
        .map((t) => t.trim().slice(0, 64))
        .filter(Boolean)
        .slice(0, 6),
      dietary: editingProduct?.dietary ?? ['vegetarian'],
      allergens: editingProduct?.allergens ?? [],
      substituteIds: editingProduct?.substituteIds ?? [],
    };

    await upsertProduct(nextProduct);
    setShowProductForm(false);
    setEditingProduct(null);
  };

  const handleQuickToggleStock = async (prod: Product) => {
    const nextInStock = !prod.inStock;
    await upsertProduct({
      ...prod,
      inStock: nextInStock,
      stockCount: nextInStock ? Math.max(10, prod.stockCount) : 0,
    });
  };

  const handleQuickPriceChange = async (prod: Product, delta: number) => {
    const nextPrice = Math.max(5, prod.price + delta);
    await upsertProduct({
      ...prod,
      price: nextPrice,
      mrp: Math.max(prod.mrp, nextPrice),
    });
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = catName.trim();
    if (trimmed.length < 2) return;
    const slug = trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const id = `cat_${slug.replace(/-/g, '_')}`;
    const newCat: CategoryInfo = {
      id,
      name: trimmed,
      slug,
      description: catDescription.trim() || `${trimmed} groceries and daily essentials.`,
      displayOrder: categories.length + 1,
      image: '',
    };
    await upsertCategory(newCat);
    setCatName('');
    setCatDescription('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-[#2F6B4F]">
            Role 4 · Admin, Dark Store Ops &amp; AI Metrics
          </p>
          <h1 className="font-display text-3xl font-extrabold text-[#17211B] mt-0.5">
            Operations &amp; AI Telemetry Dashboard
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isAdmin && (
            <button
              type="button"
              onClick={() => void syncSeedCatalogueToFirestore()}
              className="px-4 py-2 rounded-xl border border-[#2F6B4F] text-[#2F6B4F] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#EEF4F0]"
            >
              <CloudUpload className="w-4 h-4" />
              <span>
                {catalogueSyncedToCloud ? 'Re-sync Catalogue to Firestore' : 'Sync Catalogue to Firestore'}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={openNewProductForm}
            className="px-4 py-2 rounded-xl bg-[#2F6B4F] hover:bg-[#214E39] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
          </button>
          <button
            type="button"
            onClick={resetDemoData}
            className="px-4 py-2 rounded-xl border border-[#D9DFD5] bg-white hover:bg-[#F7F8F5] text-[#17211B] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Demo Data</span>
          </button>
        </div>
      </div>

      {/* Store & Ops KPIs Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Store and Ops KPIs">
        <div className="bg-white rounded-2xl border border-[#E3E7DF] p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#526158]">
            <span>Total GMV</span>
            <IndianRupee className="w-4 h-4 text-[#2F6B4F]" />
          </div>
          <p className="font-display text-3xl font-extrabold text-[#17211B] mt-2 tabular-nums">
            ₹{kpis.totalGmv.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#526158] mt-1 tabular-nums">
            Across {orders.filter((o) => o.status !== 'cancelled').length} non-cancelled orders
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E3E7DF] p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#526158]">
            <span>Active Orders</span>
            <ShoppingBag className="w-4 h-4 text-[#F2A900]" />
          </div>
          <p className="font-display text-3xl font-extrabold text-[#17211B] mt-2 tabular-nums">
            {kpis.activeOrdersCount}
          </p>
          <p className="text-xs text-[#526158] mt-1">
            Placed, picking, packed &amp; out for delivery
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E3E7DF] p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#526158]">
            <span>Avg Delivery Time</span>
            <Clock className="w-4 h-4 text-[#2F6B4F]" />
          </div>
          <p className="font-display text-3xl font-extrabold text-[#17211B] mt-2 tabular-nums">
            {kpis.avgDeliveryTimeMins} mins
          </p>
          <p className="text-xs text-[#2F6B4F] font-semibold mt-1">
            Quick-commerce SLA target: &le; 10 mins
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E3E7DF] p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#526158]">
            <span>Low-Stock Alerts</span>
            <AlertTriangle className="w-4 h-4 text-[#B45309]" />
          </div>
          <p className="font-display text-3xl font-extrabold text-[#B45309] mt-2 tabular-nums">
            {kpis.lowStockAlerts.length}
          </p>
          <p className="text-xs text-[#526158] mt-1 tabular-nums">
            {kpis.outOfStockCount} OOS in {selectedStoreObj.name.split(' • ')[0]}
          </p>
        </div>
      </section>

      {/* AI Product Telemetry Panel */}
      <section
        className="bg-white rounded-2xl border border-[#E3E7DF] p-6 space-y-4"
        aria-label="AI Product Telemetry"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#F0F3EE]">
          <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-[#2F6B4F]" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#17211B]">
                Dish2Cart AI Product Telemetry
              </h2>
              <p className="text-xs text-[#526158]">
                Live session quality signals tracked against production launch thresholds ({aiTelemetry.sessionsRun} AI runs)
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2F6B4F] tabular-nums">
            <BarChart3 className="w-4 h-4" />
            Time-to-Cart: AI {kpis.avgAiTimeToCartSeconds}s vs Manual {kpis.avgManualTimeToCartSeconds}s
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {[
            {
              label: 'Cart Acceptance Rate',
              value: `${kpis.cartAcceptanceRate}%`,
              target: 'Target: > 82%',
              pass: kpis.cartAcceptanceRate >= 82,
            },
            {
              label: 'Mapping Precision',
              value: `${kpis.mappingPrecisionRate}%`,
              target: `Target: ≥ 95% (${kpis.wrongItemRate}% wrong flags)`,
              pass: kpis.mappingPrecisionRate >= 95,
            },
            {
              label: 'End-to-End AI Latency',
              value: `${kpis.avgAiLatencySeconds}s`,
              target: 'Target: < 1.8s',
              pass: kpis.avgAiLatencySeconds < 1.8,
            },
            {
              label: 'Smart Swap Acceptance',
              value: `${kpis.subAcceptanceRate}%`,
              target: `${aiTelemetry.subsAccepted}/${aiTelemetry.subsOffered} swaps accepted`,
              pass: kpis.subAcceptanceRate >= 70,
            },
            {
              label: 'AI Avg Time-to-Cart',
              value: `${kpis.avgAiTimeToCartSeconds}s`,
              target: `Target: < 90s (Manual ${kpis.avgManualTimeToCartSeconds}s)`,
              pass: kpis.avgAiTimeToCartSeconds < 90,
            },
          ].map((metric) => (
            <div
              key={metric.label}
              className={`p-4 rounded-xl border ${
                metric.pass ? 'bg-[#EEF4F0]/60 border-[#2F6B4F]/25' : 'bg-[#FFFBEB] border-[#FDE68A]'
              }`}
            >
              <p className="text-xs font-semibold text-[#526158]">{metric.label}</p>
              <p className="font-display text-2xl font-extrabold text-[#17211B] mt-1 tabular-nums">
                {metric.value}
              </p>
              <p
                className={`text-[11px] font-semibold mt-1 tabular-nums ${
                  metric.pass ? 'text-[#2F6B4F]' : 'text-[#B45309]'
                }`}
              >
                {metric.target}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Mode Clarity Banner */}
      <div className="bg-white rounded-2xl border border-[#E3E7DF] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs sm:text-sm text-[#526158]">
          {isAdmin ? (
            <>
              <span className="font-semibold text-[#2F6B4F]">Firestore Admin Active</span> ({user?.email}) — master product/order edits sync to Cloud Firestore and localStorage.
            </>
          ) : (
            <>
              <span className="font-semibold text-[#2F6B4F]">Live Store State Active</span> — dark-store inventory toggles and stock edits immediately affect Dish2Cart AI Smart Swaps and customer checkout availability.
            </>
          )}
        </p>
        {!user && (
          <button
            type="button"
            onClick={() => void loginWithGoogle()}
            className="px-3.5 py-2 rounded-xl bg-[#2F6B4F] text-white text-xs font-semibold whitespace-nowrap shrink-0"
          >
            Admin Google Sign In
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#E3E7DF] pb-3">
        {(
          [
            { id: 'inventory', label: `Live Dark Store Inventory (${storeScopedProducts.length})` },
            { id: 'products', label: `Master Catalogue (${products.length})` },
            { id: 'categories', label: `Categories (${categories.length})` },
            { id: 'orders', label: `All Orders (${orders.length})` },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
              tab === item.id
                ? 'bg-[#2F6B4F] text-white'
                : 'bg-white border border-[#E3E7DF] text-[#526158] hover:text-[#17211B]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Add/Edit Product Form */}
      {showProductForm && (
        <form
          onSubmit={handleSaveProduct}
          className="bg-white rounded-2xl border border-[#2F6B4F] p-6 space-y-4 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#17211B]">
              {editingProduct ? `Edit Product: ${editingProduct.name}` : 'Add New Product'}
            </h2>
            <button
              type="button"
              onClick={() => setShowProductForm(false)}
              className="text-xs font-semibold text-[#526158] hover:text-[#17211B]"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label htmlFor="admin-prod-name" className="block text-xs font-semibold mb-1">
                Product Name
              </label>
              <input
                id="admin-prod-name"
                type="text"
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                placeholder="Organic Kashmiri Walnuts"
                className="w-full px-3 py-2 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm"
              />
            </div>
            <div>
              <label htmlFor="admin-prod-brand" className="block text-xs font-semibold mb-1">
                Brand
              </label>
              <input
                id="admin-prod-brand"
                type="text"
                value={pBrand}
                onChange={(e) => setPBrand(e.target.value)}
                placeholder="Farmley"
                className="w-full px-3 py-2 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm"
              />
            </div>
            <div>
              <label htmlFor="admin-prod-category" className="block text-xs font-semibold mb-1">
                Category
              </label>
              <select
                id="admin-prod-category"
                value={pCategory}
                onChange={(e) => setPCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm"
              >
                {Array.from(
                  new Set([
                    ...categories.map((c) => c.name),
                    'Bakery',
                    'Frozen Foods',
                    'Instant Foods',
                    'Personal Care',
                    'Beauty & Skincare',
                    'Baby Care',
                    'Cleaning Products',
                    'Household Essentials',
                  ]),
                ).map((catNameOption) => (
                  <option key={catNameOption} value={catNameOption}>
                    {catNameOption}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="admin-prod-price" className="block text-xs font-semibold mb-1">
                Price (₹)
              </label>
              <input
                id="admin-prod-price"
                type="number"
                min="1"
                value={pPrice}
                onChange={(e) => setPPrice(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="admin-prod-mrp" className="block text-xs font-semibold mb-1">
                MRP (₹)
              </label>
              <input
                id="admin-prod-mrp"
                type="number"
                min="1"
                value={pMrp}
                onChange={(e) => setPMrp(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="admin-prod-unit" className="block text-xs font-semibold mb-1">
                Pack Size / Unit
              </label>
              <input
                id="admin-prod-unit"
                type="text"
                value={pUnit}
                onChange={(e) => setPUnit(e.target.value)}
                placeholder="250 g"
                className="w-full px-3 py-2 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm"
              />
            </div>
            <div>
              <label htmlFor="admin-prod-stock" className="block text-xs font-semibold mb-1">
                Stock Count
              </label>
              <input
                id="admin-prod-stock"
                type="number"
                min="0"
                value={pStockCount}
                onChange={(e) => setPStockCount(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="admin-prod-tags" className="block text-xs font-semibold mb-1">
                Product Tags &amp; Badges (comma separated)
              </label>
              <input
                id="admin-prod-tags"
                type="text"
                value={pTags}
                onChange={(e) => setPTags(e.target.value)}
                placeholder="High Protein, No Added Sugar, Organic"
                className="w-full px-3 py-2 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={pInStock}
                  onChange={(e) => setPInStock(e.target.checked)}
                  className="accent-[#2F6B4F]"
                />
                <span>Available in stock</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="admin-prod-highlights" className="block text-xs font-semibold mb-1">
                Key Highlights (comma separated)
              </label>
              <input
                id="admin-prod-highlights"
                type="text"
                value={pHighlights}
                onChange={(e) => setPHighlights(e.target.value)}
                placeholder="High protein, No added sugar, Organic"
                className="w-full px-3 py-2 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm"
              />
            </div>
            <div>
              <label htmlFor="admin-prod-desc" className="block text-xs font-semibold mb-1">
                Description
              </label>
              <input
                id="admin-prod-desc"
                type="text"
                value={pDescription}
                onChange={(e) => setPDescription(e.target.value)}
                placeholder="Short product description"
                className="w-full px-3 py-2 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm"
              />
            </div>
          </div>

          {/* Automatic & Manual Product Image Control + Live Preview */}
          <div className="p-4 rounded-xl bg-[#F7F8F5] border border-[#E3E7DF] flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="w-20 h-20 rounded-xl overflow-hidden bg-white border border-[#D9DFD5] shrink-0">
              <ProductImage
                product={{
                  id: editingProduct?.id || 'admin_form_preview',
                  name: pName.trim() || 'Product Preview',
                  brand: pBrand.trim() || 'Dish2Cart',
                  category: pCategory,
                  unit: pUnit.trim() || '1 pack',
                  imageUrl: pImageUrl.trim() || undefined,
                }}
                size="xs"
              />
            </div>

            <div className="flex-1 w-full space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="admin-prod-image" className="text-xs font-semibold text-[#17211B]">
                  Product Image URL (leave blank to auto-fetch on save)
                </label>
                <button
                  type="button"
                  disabled={fetchingImage}
                  onClick={() => void handleAutoFetchProductImage()}
                  className="px-3 py-1.5 rounded-lg bg-[#EEF4F0] hover:bg-[#2F6B4F] text-[#2F6B4F] hover:text-white border border-[#2F6B4F]/30 text-xs font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
                >
                  {fetchingImage ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Fetching...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Auto-Fetch Real Image</span>
                    </>
                  )}
                </button>
              </div>
              <input
                id="admin-prod-image"
                type="url"
                value={pImageUrl}
                onChange={(e) => setPImageUrl(e.target.value)}
                placeholder="https://... (or click Auto-Fetch Real Image)"
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#D9DFD5] text-xs"
              />
              {imageFetchHint && (
                <p className="text-[11px] font-medium text-[#2F6B4F]">{imageFetchHint}</p>
              )}
            </div>
          </div>

          {formError && <p className="text-xs text-[#B91C1C]">{formError}</p>}

          <div className="flex justify-end gap-2">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#2F6B4F] text-white text-xs font-semibold hover:bg-[#214E39]"
            >
              {editingProduct ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      )}

      {/* TAB 1: LIVE DARK STORE INVENTORY */}
      {tab === 'inventory' && (
        <div className="bg-white rounded-2xl border border-[#E3E7DF] overflow-hidden">
          <div className="p-4 border-b border-[#E3E7DF] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="admin-store-select" className="text-xs font-bold text-[#17211B]">
                Dark Store:
              </label>
              <select
                id="admin-store-select"
                value={selectedInvStoreId}
                onChange={(e) => setSelectedInvStoreId(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-xs font-semibold text-[#17211B]"
              >
                {darkStores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.statusLabel}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setInvOnlyLowStock((v) => !v)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  invOnlyLowStock
                    ? 'bg-[#FFFBEB] border-[#F59E0B] text-[#92400E]'
                    : 'bg-white border-[#D9DFD5] text-[#526158]'
                }`}
              >
                Low / OOS Only ({kpis.lowStockAlerts.length})
              </button>
            </div>

            <div className="flex items-center gap-3">
              <input
                type="search"
                value={invFilterText}
                onChange={(e) => setInvFilterText(e.target.value)}
                placeholder="Search SKU, brand, aisle..."
                aria-label="Filter dark store inventory"
                className="w-full sm:w-64 px-3.5 py-2 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-xs focus:outline-none focus:border-[#2F6B4F]"
              />
              <span className="text-xs text-[#526158] tabular-nums shrink-0">
                {filteredInventory.length} SKUs
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F7F8F5] text-xs font-semibold text-[#526158] border-b border-[#E3E7DF]">
                  <th className="py-3 px-4">SKU / Brand</th>
                  <th className="py-3 px-4">Rack Location</th>
                  <th className="py-3 px-4">Stock Qty</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Live Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F3EE]">
                {filteredInventory.map((prod) => (
                  <tr key={prod.id} className="hover:bg-[#FAFBFA]">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#17211B]">{prod.name}</p>
                      <p className="text-xs text-[#526158]">
                        {prod.brand} · {prod.unit} · ₹{prod.price}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-[#526158]">
                      {prod.rackLocation || 'Aisle A1 - Rack 1'}
                    </td>
                    <td className="py-3 px-4">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateStoreStock(
                              selectedInvStoreId,
                              prod.id,
                              Math.max(0, prod.stockCount - 1),
                            )
                          }
                          aria-label={`Decrease stock for ${prod.name}`}
                          className="px-2 py-1 rounded border border-[#D9DFD5] text-xs font-bold hover:bg-[#F7F8F5]"
                        >
                          −1
                        </button>
                        <input
                          type="number"
                          min={0}
                          max={999}
                          value={prod.stockCount}
                          onChange={(e) =>
                            updateStoreStock(
                              selectedInvStoreId,
                              prod.id,
                              Number(e.target.value) || 0,
                            )
                          }
                          aria-label={`Stock count for ${prod.name}`}
                          className="w-16 px-2 py-1 rounded border border-[#D9DFD5] text-center text-xs font-bold tabular-nums bg-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateStoreStock(selectedInvStoreId, prod.id, prod.stockCount + 5, true)
                          }
                          aria-label={`Add 5 stock for ${prod.name}`}
                          className="px-2 py-1 rounded border border-[#D9DFD5] text-xs font-bold hover:bg-[#F7F8F5]"
                        >
                          +5
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold tabular-nums ${
                          prod.inStock && prod.stockCount > 6
                            ? 'bg-[#EEF4F0] text-[#2F6B4F]'
                            : prod.inStock
                              ? 'bg-[#FEF3C7] text-[#92400E]'
                              : 'bg-[#FEF2F2] text-[#B91C1C]'
                        }`}
                      >
                        {!prod.inStock || prod.stockCount <= 0
                          ? 'Out of Stock'
                          : prod.stockCount <= 6
                            ? `Low (${prod.stockCount})`
                            : `In Stock (${prod.stockCount})`}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => {
                          const nextInStock = !prod.inStock;
                          updateStoreStock(
                            selectedInvStoreId,
                            prod.id,
                            nextInStock ? Math.max(15, prod.stockCount) : 0,
                            nextInStock,
                          );
                          showToast(
                            `${prod.name} marked ${nextInStock ? 'In Stock' : 'Out of Stock'} in ${selectedStoreObj.name}`,
                          );
                        }}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                          prod.inStock
                            ? 'border-[#FCA5A5] text-[#B91C1C] hover:bg-[#FEF2F2]'
                            : 'border-[#2F6B4F] text-[#2F6B4F] hover:bg-[#EEF4F0]'
                        }`}
                      >
                        {prod.inStock ? 'Toggle OOS' : 'Mark In Stock'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updateStoreStock(selectedInvStoreId, prod.id, 25, true);
                          showToast(`Restocked ${prod.name} to 25 units`);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#2F6B4F] hover:bg-[#214E39] text-white text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <PackageCheck className="w-3.5 h-3.5" />
                        <span>Restock</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: MASTER PRODUCTS */}
      {tab === 'products' && (
        <div className="bg-white rounded-2xl border border-[#E3E7DF] overflow-hidden">
          <div className="p-4 border-b border-[#E3E7DF] flex items-center justify-between gap-4">
            <input
              type="search"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter products by name, brand, or category..."
              aria-label="Filter admin product table"
              className="w-full max-w-sm px-3.5 py-2 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm focus:outline-none focus:border-[#2F6B4F]"
            />
            <span className="text-xs text-[#526158] tabular-nums shrink-0">
              {filteredProducts.length} items
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F7F8F5] text-xs font-semibold text-[#526158] border-b border-[#E3E7DF]">
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Price</th>
                  <th className="py-3 px-4">Stock</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F3EE]">
                {filteredProducts.map((prod) => (
                  <tr key={prod.id} className="hover:bg-[#FAFBFA]">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg overflow-hidden bg-white border border-[#E3E7DF] shrink-0">
                          <ProductImage product={prod} size="xs" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#17211B]">{prod.name}</p>
                          <p className="text-xs text-[#526158]">
                            {prod.brand} <span aria-hidden="true">·</span> {prod.unit}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#526158]">{prod.category}</td>
                    <td className="py-3 px-4 tabular-nums">
                      <div className="inline-flex items-center gap-2">
                        <span className="font-bold text-[#17211B]">₹{prod.price}</span>
                        <button
                          type="button"
                          onClick={() => void handleQuickPriceChange(prod, -5)}
                          aria-label={`Decrease price of ${prod.name}`}
                          className="px-1.5 py-0.5 rounded border border-[#D9DFD5] text-xs hover:bg-[#F7F8F5]"
                        >
                          −5
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleQuickPriceChange(prod, 5)}
                          aria-label={`Increase price of ${prod.name}`}
                          className="px-1.5 py-0.5 rounded border border-[#D9DFD5] text-xs hover:bg-[#F7F8F5]"
                        >
                          +5
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => void handleQuickToggleStock(prod)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold tabular-nums ${
                          prod.inStock
                            ? 'bg-[#EEF4F0] text-[#2F6B4F]'
                            : 'bg-[#FEF3C7] text-[#92400E]'
                        }`}
                      >
                        {prod.inStock ? `In Stock (${prod.stockCount})` : 'Out of Stock'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditProductForm(prod)}
                        aria-label={`Edit ${prod.name}`}
                        className="p-1.5 rounded-lg border border-[#D9DFD5] text-[#17211B] hover:bg-[#F7F8F5]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteProduct(prod.id)}
                        aria-label={`Delete ${prod.name}`}
                        className="p-1.5 rounded-lg border border-[#FECACA] text-[#B91C1C] hover:bg-[#FEF2F2]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: CATEGORIES */}
      {tab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddCategory}
            className="lg:col-span-4 bg-white rounded-2xl border border-[#E3E7DF] p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-[#17211B]">Add Category</h2>
            <div>
              <label htmlFor="admin-cat-name" className="block text-xs font-semibold mb-1">
                Category Name
              </label>
              <input
                id="admin-cat-name"
                type="text"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Bakery & Breads"
                className="w-full px-3 py-2 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm"
              />
            </div>
            <div>
              <label htmlFor="admin-cat-desc" className="block text-xs font-semibold mb-1">
                Description
              </label>
              <input
                id="admin-cat-desc"
                type="text"
                value={catDescription}
                onChange={(e) => setCatDescription(e.target.value)}
                placeholder="Freshly baked pav, sourdough, and buns."
                className="w-full px-3 py-2 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#2F6B4F] text-white text-xs font-semibold hover:bg-[#214E39]"
            >
              Add Category
            </button>
          </form>

          <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E3E7DF] divide-y divide-[#F0F3EE]">
            {categories.map((cat) => {
              const prodCount = products.filter((p) => p.category === cat.name).length;
              return (
                <div key={cat.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-display font-bold text-[#17211B]">
                      {cat.name}{' '}
                      <span className="text-xs font-normal text-[#526158] tabular-nums">
                        ({prodCount} products)
                      </span>
                    </p>
                    <p className="text-xs text-[#526158] mt-0.5">{cat.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void deleteCategory(cat.id)}
                    aria-label={`Delete category ${cat.name}`}
                    className="p-2 rounded-lg border border-[#FECACA] text-[#B91C1C] hover:bg-[#FEF2F2] shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: ORDERS */}
      {tab === 'orders' && (
        <div className="bg-white rounded-2xl border border-[#E3E7DF] divide-y divide-[#F0F3EE]">
          {orders.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#526158]">
              No customer demo orders placed yet.
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <p className="text-xs text-[#526158] tabular-nums">
                    #{order.id} <span aria-hidden="true">·</span> {order.customerName}{' '}
                    <span aria-hidden="true">·</span> {order.darkStoreName || 'Store #01'}{' '}
                    <span aria-hidden="true">·</span> {order.orderType || 'Standard Order'}
                  </p>
                  <p className="text-sm font-bold text-[#17211B] mt-0.5 tabular-nums">
                    ₹{order.total} <span aria-hidden="true">·</span> {order.items.length} items{' '}
                    <span aria-hidden="true">·</span> {order.paymentMethod}{' '}
                    {order.deliveryOtp ? `· OTP ${order.deliveryOtp}` : ''}
                  </p>
                  <p className="text-xs text-[#526158] mt-0.5">{order.deliveryAddress}</p>
                  {order.returnRequest && (
                    <div className="mt-2 px-3 py-2 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E] space-y-0.5">
                      <p className="font-bold">
                        Return Requested · ₹{order.returnRequest.refundAmount} ({order.returnRequest.refundMethod})
                      </p>
                      <p>
                        Reason: {order.returnRequest.reason}
                        {order.returnRequest.note ? ` — "${order.returnRequest.note}"` : ''}
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex flex-col sm:items-end gap-2 shrink-0">
                  <select
                    value={order.status}
                    onChange={(e) => void updateOrderStatus(order.id, e.target.value as OrderStatus)}
                    aria-label={`Update status for order ${order.id}`}
                    className="px-3 py-2 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-xs font-semibold text-[#17211B]"
                  >
                    <option value="placed">Placed</option>
                    <option value="picking">Picking in Store</option>
                    <option value="packed_ready">Packed &amp; Ready</option>
                    <option value="out_for_delivery">Out for Delivery</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                  {order.returnRequest && (
                    <select
                      value={order.returnRequest.status}
                      onChange={(e) =>
                        void updateReturnStatus(order.id, e.target.value as ReturnStatus)
                      }
                      aria-label={`Update return status for order ${order.id}`}
                      className="px-3 py-1.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs font-semibold text-[#92400E]"
                    >
                      <option value="requested">Return Requested</option>
                      <option value="pickup_scheduled">Pickup Scheduled</option>
                      <option value="picked_up">Picked Up</option>
                      <option value="refund_initiated">Refund Initiated</option>
                      <option value="refunded">Refunded</option>
                    </select>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
