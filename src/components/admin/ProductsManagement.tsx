import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { useCurrency } from "@/hooks/useCurrency";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Edit2, Plus, Trash2, Sparkles, Upload, Star,
  X, Loader2, Image, ArrowRight, Package, FileText,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

/* ─── Types ─────────────────────────────────────────────── */
interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  stock_quantity: number | null;
  is_active: boolean | null;
  image_url: string | null;
  created_at: string;
}

interface ProductImage {
  id: string;
  product_id: string;
  image_url: string;
  alt_text: string | null;
  display_order: number;
  is_primary: boolean | null;
}

// Staged image before upload (for new products)
interface StagedImage {
  file: File;
  preview: string;
}

/* ─── Component ─────────────────────────────────────────── */
export function ProductsManagement() {
  const { formatPrice, getCurrentCurrency } = useCurrency();
  const { toast } = useToast();
  const fileInputRef        = useRef<HTMLInputElement>(null);
  const videoInputRef       = useRef<HTMLInputElement>(null);
  const contentImageInputRef = useRef<HTMLInputElement>(null);
  const [uploadingContent, setUploadingContent] = useState(false);

  // List
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingList, setLoadingList] = useState(true);

  // Form mode: null = list only | "create" | product id = editing
  const [mode, setMode] = useState<null | "create" | string>(null);
  const editingProduct = typeof mode === "string" && mode !== "create"
    ? products.find(p => p.id === mode) ?? null
    : null;

  // Form fields
  const [form, setForm] = useState({
    name: "", description: "", price: "", stock_quantity: "", is_active: true, image_url: "",
  });
  const [aiKeywords, setAiKeywords] = useState("");
  const [saving, setSaving] = useState(false);

  // Images for existing product
  const [images, setImages] = useState<ProductImage[]>([]);
  const [loadingImgs, setLoadingImgs] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Staged images for new product (uploaded after product is created)
  const [stagedImages, setStagedImages] = useState<StagedImage[]>([]);

  // Product content stored in site_content table — independent per product
  const [content, setContent] = useState({
    nameEn:        "" as string,
    descriptionEn: "" as string,
    contentImages: [] as string[],
    features:    ["", "", "", "", "", ""] as string[],
    ingredients: [
      { name: "", benefit: "" }, { name: "", benefit: "" },
      { name: "", benefit: "" }, { name: "", benefit: "" },
      { name: "", benefit: "" }, { name: "", benefit: "" },
      { name: "", benefit: "" },
    ] as { name: string; benefit: string }[],
    specs: [
      { label: "", value: "" }, { label: "", value: "" },
      { label: "", value: "" }, { label: "", value: "" },
      { label: "", value: "" },
    ] as { label: string; value: string }[],
    howToUse: ["", "", "", "", ""] as string[],
    faq:      [{ q: "", a: "" }, { q: "", a: "" }, { q: "", a: "" }] as { q: string; a: string }[],
  });
  const [savingContent, setSavingContent] = useState(false);
  const [contentTab, setContentTab] = useState("features");

  /* ── Fetch ── */
  useEffect(() => { fetchProducts(); }, []);

  const fetchProducts = async () => {
    setLoadingList(true);
    const { data } = await supabase
      .from("products").select("*").order("created_at", { ascending: false });
    setProducts(data || []);
    setLoadingList(false);
  };

  const fetchImages = async (productId: string) => {
    setLoadingImgs(true);
    const { data } = await supabase
      .from("product_images").select("*")
      .eq("product_id", productId).order("display_order");
    setImages(data || []);
    setLoadingImgs(false);
  };

  /* ── Fetch & Save product content ── */
  const emptyContent = () => ({
    nameEn:        "",
    descriptionEn: "",
    contentImages: [] as string[],
    features:    ["", "", "", "", "", ""] as string[],
    ingredients: Array(7).fill(null).map(() => ({ name: "", benefit: "" })),
    specs:       Array(5).fill(null).map(() => ({ label: "", value: "" })),
    howToUse:    ["", "", "", "", ""] as string[],
    faq:         Array(3).fill(null).map(() => ({ q: "", a: "" })),
  });

  const fetchContent = async (productId: string) => {
    const { data } = await supabase
      .from("site_content").select("content")
      .eq("section", `product_${productId}`).maybeSingle();
    if (data?.content) {
      const c = data.content as any;
      const base = emptyContent();
      setContent({
        nameEn:        c.nameEn        || "",
        descriptionEn: c.descriptionEn || "",
        contentImages: Array.isArray(c.contentImages) ? c.contentImages : [],
        features:    Array.isArray(c.features)    ? [...c.features,    ...base.features].slice(0, 6)    : base.features,
        ingredients: Array.isArray(c.ingredients) ? [...c.ingredients, ...base.ingredients].slice(0, 7) : base.ingredients,
        specs:       Array.isArray(c.specs)       ? [...c.specs,       ...base.specs].slice(0, 5)       : base.specs,
        howToUse:    Array.isArray(c.howToUse)    ? [...c.howToUse,    ...base.howToUse].slice(0, 5)    : base.howToUse,
        faq:         Array.isArray(c.faq)         ? [...c.faq,         ...base.faq].slice(0, 3)         : base.faq,
      });
    } else {
      setContent(emptyContent());
    }
  };

  const saveContent = async (productId: string) => {
    setSavingContent(true);
    try {
      const section = `product_${productId}`;
      const { data: existing } = await supabase
        .from("site_content").select("id, content").eq("section", section).maybeSingle();

      const payload = {
        section,
        title: `محتوى المنتج`,
        description: "",
        content: {
          // Keep saved fields that this form does not show (e.g. the English lists under "en").
          ...((existing?.content as Record<string, unknown> | undefined) ?? {}),
          nameEn:        content.nameEn.trim(),
          descriptionEn: content.descriptionEn.trim(),
          contentImages: content.contentImages.filter(u => u?.trim()),
          features:    content.features.filter(f => f?.trim()),
          ingredients: content.ingredients.filter(i => i?.name?.trim()),
          specs:       content.specs.filter(s => s?.label?.trim()),
          howToUse:    content.howToUse.filter(s => s?.trim()),
          faq:         content.faq.filter(f => f?.q?.trim()),
        },
      };

      if (existing) {
        await supabase.from("site_content").update(payload).eq("id", existing.id);
      } else {
        await supabase.from("site_content").insert(payload);
      }
      toast({ title: "تم الحفظ", description: "تم حفظ محتوى المنتج بنجاح ✓" });
    } catch {
      toast({ title: "خطأ", description: "فشل في حفظ المحتوى", variant: "destructive" });
    } finally {
      setSavingContent(false);
    }
  };

  /* ── Open form ── */
  const openCreate = () => {
    setForm({ name: "", description: "", price: "", stock_quantity: "", is_active: true, image_url: "" });
    setAiKeywords("");
    setImages([]);
    setStagedImages([]);
    setContent(emptyContent());
    setContentTab("features");
    setMode("create");
  };

  const openEdit = (product: Product) => {
    setForm({
      name: product.name,
      description: product.description || "",
      price: product.price.toString(),
      stock_quantity: product.stock_quantity?.toString() || "",
      is_active: product.is_active ?? true,
      image_url: product.image_url || "",
    });
    setAiKeywords("");
    setStagedImages([]);
    setMode(product.id);
    fetchImages(product.id);
    fetchContent(product.id);
  };

  const closeForm = () => { setMode(null); setStagedImages([]); setImages([]); };

  const [generatingDesc, setGeneratingDesc] = useState(false);
  const [generatingFull, setGeneratingFull] = useState(false);

  /* ── AI Description only (original — working) ── */
  const generateDesc = async () => {
    if (!form.name.trim()) {
      toast({ title: "تنبيه", description: "أدخل اسم المنتج أولاً", variant: "destructive" });
      return;
    }
    setGeneratingDesc(true);
    try {
      const { data, error } = await supabase.functions.invoke("generate-product-description", {
        body: { productName: form.name, keywords: aiKeywords, language: "ar" },
      });
      if (error || !data?.description) throw new Error(error?.message || "لا يوجد وصف");
      setForm(f => ({ ...f, description: data.description }));
      toast({ title: "✨ تم التوليد", description: "تم توليد الوصف بالذكاء الاصطناعي" });
    } catch (err: any) {
      toast({ title: "خطأ", description: err?.message || "فشل توليد الوصف", variant: "destructive" });
    } finally {
      setGeneratingDesc(false);
    }
  };

  /* ── AI Full content — uses the same working endpoint, sequential calls ── */
  const generateFullAI = async () => {
    if (!form.name.trim()) {
      toast({ title: "تنبيه", description: "أدخل اسم المنتج أولاً", variant: "destructive" });
      return;
    }
    setGeneratingFull(true);

    // Helper: call the same working endpoint
    const call = async (keywords: string): Promise<string> => {
      const { data, error } = await supabase.functions.invoke("generate-product-description", {
        body: { productName: form.name, keywords, language: "ar" },
      });
      if (error) throw new Error(error.message);
      if (!data?.description) throw new Error("لا توجد استجابة");
      return data.description as string;
    };

    // Parse numbered/bulleted lines into clean array
    const parseLines = (text: string, max: number): string[] =>
      text.split('\n')
        .map(l => l.replace(/^[\s\-•*\d.]+/, '').trim())
        .filter(Boolean)
        .slice(0, max);

    const base = emptyContent();

    try {
      const desc = form.description || aiKeywords || form.name;

      // ── 1. Features ──
      toast({ description: "⏳ جاري توليد الفوائد..." });
      const featText = await call(
        `بناءً على هذا الوصف: "${desc}" — اكتب بالعربي 6 فوائد رئيسية مختصرة للمنتج. كل فائدة في سطر منفصل، بدون ترقيم أو نقاط.`
      );
      const features = parseLines(featText, 6);
      setContent(c => ({ ...c, features: [...features, ...base.features].slice(0, 6) }));

      // ── 2. Ingredients ──
      toast({ description: "⏳ جاري توليد المكونات..." });
      const ingText = await call(
        `بناءً على هذا الوصف: "${desc}" — اكتب بالعربي 7 مكونات طبيعية للمنتج. كل مكون في سطر بالتنسيق: اسم المكون: فائدته`
      );
      const ingredients = ingText.split('\n')
        .map(l => l.replace(/^[\s\-•*\d.]+/, '').trim())
        .filter(l => l.includes(':'))
        .slice(0, 7)
        .map(l => { const [n, ...r] = l.split(':'); return { name: n.trim(), benefit: r.join(':').trim() }; });
      setContent(c => ({ ...c, ingredients: [...ingredients, ...base.ingredients].slice(0, 7) }));

      // ── 3. Specs ──
      toast({ description: "⏳ جاري توليد المواصفات..." });
      const specText = await call(
        `بناءً على هذا الوصف: "${desc}" — اكتب بالعربي 5 مواصفات تقنية للمنتج. كل مواصفة في سطر بالتنسيق: الخاصية: القيمة`
      );
      const specs = specText.split('\n')
        .map(l => l.replace(/^[\s\-•*\d.]+/, '').trim())
        .filter(l => l.includes(':'))
        .slice(0, 5)
        .map(l => { const [label, ...r] = l.split(':'); return { label: label.trim(), value: r.join(':').trim() }; });
      setContent(c => ({ ...c, specs: [...specs, ...base.specs].slice(0, 5) }));

      // ── 4. How To Use ──
      toast({ description: "⏳ جاري توليد طريقة الاستخدام..." });
      const howText = await call(
        `بناءً على هذا الوصف: "${desc}" — اكتب بالعربي 5 خطوات لاستخدام المنتج. كل خطوة في سطر منفصل، بدون ترقيم.`
      );
      const howToUse = parseLines(howText, 5);
      setContent(c => ({ ...c, howToUse: [...howToUse, ...base.howToUse].slice(0, 5) }));

      // ── 5. FAQ ──
      toast({ description: "⏳ جاري توليد الأسئلة الشائعة..." });
      const faqText = await call(
        `بناءً على هذا الوصف: "${desc}" — اكتب بالعربي 3 أسئلة شائعة مع إجاباتها. كل سؤال وجواب في سطرين: س: السؤال؟ / ج: الإجابة`
      );
      const faqLines = faqText.split('\n').map(l => l.trim()).filter(Boolean);
      const faq: { q: string; a: string }[] = [];
      let currentQ = '';
      for (const line of faqLines) {
        if (line.startsWith('س:') || line.startsWith('سؤال')) {
          currentQ = line.replace(/^س:\s*|^سؤال\s*\d*:\s*/i, '').trim();
        } else if ((line.startsWith('ج:') || line.startsWith('جواب')) && currentQ) {
          faq.push({ q: currentQ, a: line.replace(/^ج:\s*|^جواب\s*\d*:\s*/i, '').trim() });
          currentQ = '';
        }
      }
      // Fallback: pair lines if parsing failed
      if (faq.length === 0) {
        for (let i = 0; i + 1 < faqLines.length; i += 2) {
          faq.push({ q: faqLines[i].replace(/^[-•*\d.]+/, '').trim(), a: faqLines[i + 1].replace(/^[-•*\d.]+/, '').trim() });
        }
      }
      setContent(c => ({ ...c, faq: [...faq, ...base.faq].slice(0, 3) }));

      // Switch to features tab so user sees the result
      setContentTab("features");

      toast({
        title: "✨ تم توليد المحتوى الكامل",
        description: "تم ملء الفوائد، المكونات، المواصفات، الاستخدام والأسئلة",
      });
    } catch (err: any) {
      toast({ title: "خطأ", description: err?.message || "فشل توليد المحتوى", variant: "destructive" });
    } finally {
      setGeneratingFull(false);
    }
  };

  /* ── Save product ── */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.price) {
      toast({ title: "تنبيه", description: "الاسم والسعر مطلوبان", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description || null,
        price: parseFloat(form.price),
        stock_quantity: form.stock_quantity ? parseInt(form.stock_quantity) : null,
        is_active: form.is_active,
        image_url: form.image_url || null,
        updated_at: new Date().toISOString(),
      };

      let productId = editingProduct?.id;

      if (editingProduct) {
        const { error } = await supabase.from("products").update(payload).eq("id", productId!);
        if (error) throw error;
        toast({ title: "تم التحديث", description: "تم تحديث المنتج بنجاح ✓" });
      } else {
        const { data, error } = await supabase
          .from("products").insert({ ...payload, created_at: new Date().toISOString() })
          .select().single();
        if (error || !data) throw error;
        productId = data.id;
        toast({ title: "تم الإنشاء", description: "تم إنشاء المنتج بنجاح ✓" });

        // Upload any staged images
        if (stagedImages.length > 0 && productId) {
          await uploadStagedImages(productId, stagedImages);
          setStagedImages([]);
        }

        // Save content if any was filled
        const hasContent =
          content.features.some(f => f?.trim()) ||
          content.ingredients.some(i => i?.name?.trim()) ||
          content.specs.some(s => s?.label?.trim()) ||
          content.howToUse.some(s => s?.trim()) ||
          content.faq.some(f => f?.q?.trim());

        if (hasContent && productId) {
          await saveContent(productId);
        }

        // Switch to edit mode
        setMode(productId!);
        fetchImages(productId!);
        fetchContent(productId!);
        fetchProducts();
        setSaving(false);
        return;
      }

      fetchProducts();
      closeForm();
    } catch (err) {
      console.error(err);
      toast({ title: "خطأ", description: "فشل في حفظ المنتج", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  /* ── Upload staged images after product creation ── */
  const uploadStagedImages = async (productId: string, staged: StagedImage[]) => {
    for (let i = 0; i < staged.length; i++) {
      const file = staged[i].file;
      const ext = file.name.split(".").pop();
      const path = `${productId}/${Date.now()}-${i}.${ext}`;
      const { error: upErr } = await supabase.storage.from("product-images").upload(path, file);
      if (upErr) continue;
      const { data: { publicUrl } } = supabase.storage.from("product-images").getPublicUrl(path);
      await supabase.from("product_images").insert({
        product_id: productId,
        image_url: publicUrl,
        alt_text: file.name.replace(/\.[^/.]+$/, ""),
        display_order: i,
        is_primary: i === 0,
      });
    }
    toast({ title: "تم الرفع", description: `تم رفع ${staged.length} صورة` });
  };

  /* ── Upload image for existing product ── */
  const uploadImage = async (file: File) => {
    if (!editingProduct) return;
    setUploading(true);
    try {
      const ext = file.name.split(".").pop();
      const path = `${editingProduct.id}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("product-images").upload(path, file);
      if (upErr) throw upErr;
      const { data: { publicUrl } } = supabase.storage.from("product-images").getPublicUrl(path);
      const nextOrder = Math.max(...images.map(i => i.display_order), -1) + 1;
      await supabase.from("product_images").insert({
        product_id: editingProduct.id,
        image_url: publicUrl,
        alt_text: file.name.replace(/\.[^/.]+$/, ""),
        display_order: nextOrder,
        is_primary: images.length === 0,
      });
      fetchImages(editingProduct.id);
      toast({ title: "تم الرفع", description: "تم رفع الصورة بنجاح ✓" });
    } catch {
      toast({ title: "خطأ", description: "فشل في رفع الصورة", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  /* ── Stage image for new product ── */
  const stageImage = (file: File) => {
    const preview = URL.createObjectURL(file);
    setStagedImages(prev => [...prev, { file, preview }]);
  };

  /* ── Upload content/detail images ── */
  const uploadContentImage = async (file: File) => {
    setUploadingContent(true);
    try {
      const ext  = file.name.split(".").pop();
      const pid  = editingProduct?.id || "staged";
      const path = `${pid}/content-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("product-images").upload(path, file);
      if (error) throw error;
      const { data: { publicUrl } } = supabase.storage.from("product-images").getPublicUrl(path);
      setContent(c => ({ ...c, contentImages: [...c.contentImages, publicUrl] }));
      toast({ title: "تم الرفع", description: "تم رفع صورة المحتوى ✓" });
    } catch {
      toast({ title: "خطأ", description: "فشل في رفع الصورة", variant: "destructive" });
    } finally {
      setUploadingContent(false);
    }
  };

  const removeStagedImage = (idx: number) => {
    setStagedImages(prev => {
      URL.revokeObjectURL(prev[idx].preview);
      return prev.filter((_, i) => i !== idx);
    });
  };

  /* ── Image actions for existing product ── */
  const deleteImage = async (img: ProductImage) => {
    try {
      const path = img.image_url.split("/").slice(-2).join("/");
      await supabase.storage.from("product-images").remove([path]);
      await supabase.from("product_images").delete().eq("id", img.id);
      fetchImages(editingProduct!.id);
      toast({ title: "تم الحذف", description: "تم حذف الصورة" });
    } catch {
      toast({ title: "خطأ", description: "فشل في حذف الصورة", variant: "destructive" });
    }
  };

  const setPrimary = async (imgId: string) => {
    if (!editingProduct) return;
    await supabase.from("product_images").update({ is_primary: false }).eq("product_id", editingProduct.id);
    await supabase.from("product_images").update({ is_primary: true }).eq("id", imgId);
    fetchImages(editingProduct.id);
  };

  /* ── Delete product ── */
  const deleteProduct = async (productId: string) => {
    if (!confirm("هل أنت متأكد من حذف هذا المنتج؟")) return;
    const { error } = await supabase.from("products").delete().eq("id", productId);
    if (error?.code === "23503") {
      await supabase.from("products")
        .update({ is_active: false, stock_quantity: 0, updated_at: new Date().toISOString() })
        .eq("id", productId);
      toast({ title: "تمت الأرشفة", description: "المنتج مرتبط بطلبات، تم أرشفته" });
    } else if (!error) {
      toast({ title: "تم الحذف", description: "تم حذف المنتج" });
    }
    fetchProducts();
    if (mode === productId) closeForm();
  };

  /* ── Drag & Drop ── */
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith("image/"));
    if (editingProduct) {
      files.forEach(uploadImage);
    } else {
      files.forEach(stageImage);
    }
  };

  /* ─────────────────────────────────────────────────────── */
  return (
    <div className="flex gap-6 h-full">

      {/* ── LEFT: Products Table ──────────────────────────── */}
      <div className={`flex-1 space-y-4 ${mode ? "hidden lg:block lg:w-1/2 lg:flex-none" : ""}`}>
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">المنتجات ({products.length})</h2>
          <Button onClick={openCreate} className="gap-2">
            <Plus className="h-4 w-4" /> إضافة منتج
          </Button>
        </div>

        {loadingList ? (
          <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : products.length === 0 ? (
          <Card className="py-16 text-center text-muted-foreground">
            <Package className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>لا توجد منتجات حتى الآن</p>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>الصورة</TableHead>
                      <TableHead>الاسم</TableHead>
                      <TableHead>السعر</TableHead>
                      <TableHead>المخزون</TableHead>
                      <TableHead>الحالة</TableHead>
                      <TableHead>إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {products.map(p => (
                      <TableRow key={p.id} className={mode === p.id ? "bg-primary/5" : ""}>
                        <TableCell>
                          <div className="w-10 h-10 rounded-lg overflow-hidden bg-gray-100">
                            <img
                              src={p.image_url || "/images/sevengreen-logo.webp"}
                              alt={p.name}
                              className="w-full h-full object-cover"
                              onError={e => { e.currentTarget.src = "/images/sevengreen-logo.webp"; }}
                            />
                          </div>
                        </TableCell>
                        <TableCell className="font-medium max-w-[140px] truncate">{p.name}</TableCell>
                        <TableCell className="text-primary font-bold">{formatPrice(p.price)}</TableCell>
                        <TableCell>{p.stock_quantity ?? "—"}</TableCell>
                        <TableCell>
                          <Badge variant={p.is_active ? "secondary" : "destructive"} className="text-xs">
                            {p.is_active ? "نشط" : "مخفي"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button size="sm" variant="outline" onClick={() => openEdit(p)}>
                              <Edit2 className="h-3.5 w-3.5" />
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => deleteProduct(p.id)}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* ── RIGHT: Product Form ───────────────────────────── */}
      {mode && (
        <div className="w-full lg:w-[560px] shrink-0 space-y-4">
          {/* Form Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button onClick={closeForm} className="lg:hidden p-1 hover:bg-gray-100 rounded">
                <ArrowRight className="w-5 h-5" />
              </button>
              <h2 className="text-xl font-bold">
                {mode === "create" ? "إضافة منتج جديد" : "تعديل المنتج"}
              </h2>
            </div>
            <Button variant="ghost" size="sm" onClick={closeForm} className="hidden lg:flex gap-1">
              <X className="w-4 h-4" /> إغلاق
            </Button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">

            {/* ─ Section 1: الاسم (عربي + إنجليزي) ─ */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold text-gray-600 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-primary text-white text-xs flex items-center justify-center font-bold">١</span>
                  الاسم
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs flex items-center gap-1">🇸🇦 عربي *</Label>
                    <Input
                      value={form.name}
                      onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                      placeholder="صابونة سفن جرين..."
                      dir="rtl" required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs flex items-center gap-1">🇬🇧 English</Label>
                    <Input
                      value={content.nameEn}
                      onChange={e => setContent(c => ({ ...c, nameEn: e.target.value }))}
                      placeholder="Seven Green Soap..."
                      dir="ltr"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* ─ Section 2: السعر والمخزون ─ */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold text-gray-600 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-primary text-white text-xs flex items-center justify-center font-bold">٢</span>
                  السعر والمخزون
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">السعر ({getCurrentCurrency().symbol}) *</Label>
                    <Input type="number" step="0.01" min="0" value={form.price}
                      onChange={e => setForm(f => ({ ...f, price: e.target.value }))}
                      placeholder="71" required />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">المخزون</Label>
                    <Input type="number" min="0" value={form.stock_quantity}
                      onChange={e => setForm(f => ({ ...f, stock_quantity: e.target.value }))}
                      placeholder="100" />
                  </div>
                  <div className="space-y-1.5 flex flex-col justify-end">
                    <div className="flex items-center gap-2 h-10">
                      <Switch id="is_active" checked={form.is_active}
                        onCheckedChange={v => setForm(f => ({ ...f, is_active: v }))} />
                      <Label htmlFor="is_active" className="text-xs cursor-pointer">
                        {form.is_active ? "✅ نشط" : "⛔ مخفي"}
                      </Label>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* ─ Section 3: الوصف (عربي + إنجليزي) ─ */}
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold text-gray-600 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-primary text-white text-xs flex items-center justify-center font-bold">٣</span>
                    الوصف
                  </CardTitle>
                  <div className="flex gap-2">
                    <Button type="button" variant="outline" size="sm"
                      onClick={generateDesc} disabled={generatingDesc}
                      className="gap-1 text-xs">
                      {generatingDesc ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                      {generatingDesc ? "..." : "AI"}
                    </Button>
                    <Button type="button" size="sm"
                      onClick={generateFullAI} disabled={generatingFull}
                      className="gap-1 text-xs bg-violet-600 hover:bg-violet-700">
                      {generatingFull ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                      {generatingFull ? "..." : "توليد الكل ✨"}
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <Input value={aiKeywords} onChange={e => setAiKeywords(e.target.value)}
                  placeholder="كلمات مفتاحية للذكاء الاصطناعي..." className="text-xs" />
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">🇸🇦 وصف عربي</Label>
                    <Textarea value={form.description}
                      onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                      rows={5} placeholder="اكتب الوصف بالعربي..." dir="rtl" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">🇬🇧 English Description</Label>
                    <Textarea value={content.descriptionEn}
                      onChange={e => setContent(c => ({ ...c, descriptionEn: e.target.value }))}
                      rows={5} placeholder="Write description in English..." dir="ltr" />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* ─ Section 3: Images ─ */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold text-gray-700 flex items-center gap-2">
                  <Image className="w-4 h-4" />
                  الصور
                  {mode === "create" && stagedImages.length > 0 && (
                    <Badge variant="secondary" className="text-xs">{stagedImages.length} جاهزة للرفع</Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Drop zone — صور وفيديو */}
                <div className="grid grid-cols-2 gap-3">
                  {/* صور */}
                  <div
                    onDrop={handleDrop} onDragOver={e => e.preventDefault()}
                    className="border-2 border-dashed border-gray-300 hover:border-primary/50 rounded-xl p-4 text-center transition-colors cursor-pointer"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="w-6 h-6 mx-auto mb-1 text-gray-400" />
                    <p className="text-xs text-gray-600 font-medium">
                      {uploading ? "جاري الرفع..." : "رفع صور"}
                    </p>
                    <p className="text-[10px] text-gray-400 mt-0.5">PNG، JPG، WEBP</p>
                    {uploading && <Loader2 className="w-4 h-4 animate-spin mx-auto mt-1 text-primary" />}
                  </div>
                  {/* فيديو */}
                  <div
                    className="border-2 border-dashed border-purple-200 hover:border-purple-400 rounded-xl p-4 text-center transition-colors cursor-pointer"
                    onClick={() => videoInputRef.current?.click()}
                  >
                    <Star className="w-6 h-6 mx-auto mb-1 text-purple-400" />
                    <p className="text-xs text-gray-600 font-medium">رفع فيديو</p>
                    <p className="text-[10px] text-gray-400 mt-0.5">MP4، WebM، MOV</p>
                  </div>
                </div>
                <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden"
                  onChange={e => {
                    const files = Array.from(e.target.files || []);
                    if (editingProduct) files.forEach(uploadImage);
                    else files.forEach(stageImage);
                    e.target.value = "";
                  }} />
                <input ref={videoInputRef} type="file" accept="video/*" multiple className="hidden"
                  onChange={e => {
                    const files = Array.from(e.target.files || []);
                    if (editingProduct) files.forEach(uploadImage);
                    else files.forEach(stageImage);
                    e.target.value = "";
                  }} />

                {/* Staged images (new product, not yet uploaded) */}
                {mode === "create" && stagedImages.length > 0 && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-2">ستُرفع هذه الصور بعد حفظ المنتج:</p>
                    <div className="grid grid-cols-3 gap-2">
                      {stagedImages.map((s, i) => (
                        <div key={i} className="relative group rounded-lg overflow-hidden aspect-square bg-gray-100">
                          <img src={s.preview} alt="" className="w-full h-full object-cover" />
                          {i === 0 && (
                            <span className="absolute top-1 right-1 bg-yellow-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">رئيسية</span>
                          )}
                          <button
                            type="button"
                            onClick={() => removeStagedImage(i)}
                            className="absolute top-1 left-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Existing product images */}
                {editingProduct && (
                  loadingImgs ? (
                    <div className="flex justify-center py-6"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
                  ) : images.length === 0 ? (
                    <p className="text-center text-sm text-muted-foreground py-4">لا توجد صور بعد</p>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      {images.map(img => {
                        const isVid = /\.(mp4|webm|mov|ogg)(\?|$)/i.test(img.image_url);
                        return (
                        <div key={img.id} className="relative group rounded-lg overflow-hidden aspect-square bg-gray-100">
                          {isVid ? (
                            <video src={img.image_url} muted className="w-full h-full object-cover" />
                          ) : (
                            <img src={img.image_url} alt={img.alt_text || ""} className="w-full h-full object-cover" />
                          )}
                          {img.is_primary && (
                            <span className="absolute top-1 right-1 bg-yellow-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">رئيسية</span>
                          )}
                          {/* Actions overlay */}
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                            {!img.is_primary && (
                              <button
                                type="button"
                                onClick={() => setPrimary(img.id)}
                                title="تعيين كرئيسية"
                                className="bg-yellow-500 text-white rounded-full w-7 h-7 flex items-center justify-center hover:bg-yellow-600"
                              >
                                <Star className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => deleteImage(img)}
                              title="حذف"
                              className="bg-red-500 text-white rounded-full w-7 h-7 flex items-center justify-center hover:bg-red-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );})}
                    </div>
                  )
                )}
              </CardContent>
            </Card>

            {/* ─ Section 4: صور المحتوى (تظهر أسفل الوصف في صفحة المنتج) ─ */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold text-gray-600 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-primary text-white text-xs flex items-center justify-center font-bold">٤</span>
                  صور المحتوى
                  <span className="text-xs font-normal text-muted-foreground">(تظهر بالطول أسفل الوصف في صفحة المنتج)</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div
                  className="border-2 border-dashed border-orange-200 hover:border-orange-400 rounded-xl p-4 text-center cursor-pointer transition-colors"
                  onClick={() => contentImageInputRef.current?.click()}
                >
                  {uploadingContent
                    ? <Loader2 className="w-6 h-6 animate-spin mx-auto text-orange-400" />
                    : <><Image className="w-6 h-6 mx-auto mb-1 text-orange-400" />
                      <p className="text-xs text-gray-500">رفع صور محتوى (بنر، تفاصيل، مكونات...)</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">يُفضل صور بالعرض الكامل</p></>
                  }
                </div>
                <input ref={contentImageInputRef} type="file" accept="image/*" multiple className="hidden"
                  onChange={e => {
                    Array.from(e.target.files || []).forEach(uploadContentImage);
                    e.target.value = "";
                  }} />

                {/* URL input */}
                <div className="flex gap-2">
                  <Input placeholder="أو أضف رابط صورة مباشرة..." className="text-xs flex-1"
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const val = (e.currentTarget as HTMLInputElement).value.trim();
                        if (val) {
                          setContent(c => ({ ...c, contentImages: [...c.contentImages, val] }));
                          (e.currentTarget as HTMLInputElement).value = "";
                        }
                      }
                    }} />
                  <span className="text-xs text-gray-400 self-center">Enter</span>
                </div>

                {/* Preview */}
                {content.contentImages.length > 0 && (
                  <div className="space-y-2">
                    {content.contentImages.map((url, i) => (
                      <div key={i} className="relative group rounded-lg overflow-hidden">
                        <img src={url} alt="" className="w-full h-auto rounded-lg object-cover max-h-48"
                          onError={e => { e.currentTarget.style.opacity = '0.3'; }} />
                        <button type="button" onClick={() => setContent(c => ({ ...c, contentImages: c.contentImages.filter((_, j) => j !== i) }))}
                          className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* ─ Save Button ─ */}
            <div className="flex gap-3 pb-2">
              <Button type="submit" className="flex-1 gap-2" disabled={saving}>
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                {saving ? "جاري الحفظ..." : (mode === "create" ? "إضافة المنتج" : "حفظ التغييرات")}
              </Button>
              <Button type="button" variant="outline" onClick={closeForm}>
                إلغاء
              </Button>
            </div>
          </form>

          {/* ─ Section 4: Content (shown for both new and existing products) ─ */}
          <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <CardTitle className="text-base font-semibold text-gray-700 flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    محتوى صفحة المنتج
                    {mode === "create" && (
                      <span className="text-xs text-muted-foreground font-normal">(سيُحفظ عند إضافة المنتج)</span>
                    )}
                  </CardTitle>
                  <div className="flex gap-2">
                    <Button
                      type="button" size="sm" variant="outline"
                      onClick={generateFullAI} disabled={generatingFull}
                      className="gap-1.5 text-xs bg-gradient-to-r from-violet-50 to-purple-50 border-violet-200 hover:border-violet-300 text-violet-700"
                    >
                      {generatingFull
                        ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        : <Sparkles className="w-3.5 h-3.5" />
                      }
                      {generatingFull ? "جاري التوليد..." : "✨ توليد المحتوى كامل"}
                    </Button>
                    {editingProduct && (
                      <Button
                        type="button" size="sm" onClick={() => saveContent(editingProduct.id)}
                        disabled={savingContent} className="gap-1.5 text-xs"
                      >
                        {savingContent ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                        {savingContent ? "جاري الحفظ..." : "حفظ المحتوى"}
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Tabs value={contentTab} onValueChange={setContentTab}>
                  <TabsList className="w-full grid grid-cols-5 text-xs">
                    <TabsTrigger value="features">الفوائد</TabsTrigger>
                    <TabsTrigger value="ingredients">المكونات</TabsTrigger>
                    <TabsTrigger value="specs">المواصفات</TabsTrigger>
                    <TabsTrigger value="howto">الاستخدام</TabsTrigger>
                    <TabsTrigger value="faq">الأسئلة</TabsTrigger>
                  </TabsList>

                  {/* Features */}
                  <TabsContent value="features" className="space-y-2 pt-3">
                    <p className="text-xs text-muted-foreground">فوائد المنتج — تظهر في تبويب الوصف</p>
                    {content.features.map((f, i) => (
                      <Input key={i} value={f}
                        onChange={e => setContent(c => ({ ...c, features: c.features.map((v, j) => j === i ? e.target.value : v) }))}
                        placeholder={`الفائدة ${i + 1}`} className="text-sm" />
                    ))}
                  </TabsContent>

                  {/* Ingredients */}
                  <TabsContent value="ingredients" className="space-y-3 pt-3">
                    <p className="text-xs text-muted-foreground">المكونات الطبيعية — تظهر في تبويب المكونات</p>
                    {content.ingredients.map((ing, i) => (
                      <div key={i} className="grid grid-cols-2 gap-2 border rounded-lg p-2">
                        <Input value={ing.name}
                          onChange={e => setContent(c => ({ ...c, ingredients: c.ingredients.map((v, j) => j === i ? { ...v, name: e.target.value } : v) }))}
                          placeholder={`اسم المكون ${i + 1}`} className="text-sm" />
                        <Input value={ing.benefit}
                          onChange={e => setContent(c => ({ ...c, ingredients: c.ingredients.map((v, j) => j === i ? { ...v, benefit: e.target.value } : v) }))}
                          placeholder="فائدته..." className="text-sm" />
                      </div>
                    ))}
                  </TabsContent>

                  {/* Specs */}
                  <TabsContent value="specs" className="space-y-3 pt-3">
                    <p className="text-xs text-muted-foreground">مواصفات المنتج — تظهر في تبويب المواصفات</p>
                    {content.specs.map((spec, i) => (
                      <div key={i} className="grid grid-cols-2 gap-2 border rounded-lg p-2">
                        <Input value={spec.label}
                          onChange={e => setContent(c => ({ ...c, specs: c.specs.map((v, j) => j === i ? { ...v, label: e.target.value } : v) }))}
                          placeholder={`الخاصية ${i + 1} (مثل: الوزن)`} className="text-sm" />
                        <Input value={spec.value}
                          onChange={e => setContent(c => ({ ...c, specs: c.specs.map((v, j) => j === i ? { ...v, value: e.target.value } : v) }))}
                          placeholder="القيمة (مثل: 100 جرام)" className="text-sm" />
                      </div>
                    ))}
                  </TabsContent>

                  {/* How To Use */}
                  <TabsContent value="howto" className="space-y-2 pt-3">
                    <p className="text-xs text-muted-foreground">خطوات الاستخدام — تظهر في تبويب الاستخدام</p>
                    {content.howToUse.map((step, i) => (
                      <div key={i} className="flex gap-2 items-center">
                        <span className="text-xs font-bold text-primary w-5 shrink-0">{i + 1}</span>
                        <Input value={step}
                          onChange={e => setContent(c => ({ ...c, howToUse: c.howToUse.map((v, j) => j === i ? e.target.value : v) }))}
                          placeholder={`الخطوة ${i + 1}`} className="text-sm" />
                      </div>
                    ))}
                  </TabsContent>

                  {/* FAQ */}
                  <TabsContent value="faq" className="space-y-3 pt-3">
                    <p className="text-xs text-muted-foreground">أسئلة وأجوبة خاصة بهذا المنتج</p>
                    {content.faq.map((item, i) => (
                      <div key={i} className="space-y-2 border rounded-lg p-3">
                        <Input value={item.q}
                          onChange={e => setContent(c => ({ ...c, faq: c.faq.map((v, j) => j === i ? { ...v, q: e.target.value } : v) }))}
                          placeholder={`السؤال ${i + 1}`} className="text-sm font-medium" />
                        <Textarea value={item.a}
                          onChange={e => setContent(c => ({ ...c, faq: c.faq.map((v, j) => j === i ? { ...v, a: e.target.value } : v) }))}
                          placeholder="الإجابة..." rows={2} className="text-sm" />
                      </div>
                    ))}
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>

          {/* Bottom padding */}
          <div className="pb-6" />
        </div>
      )}
    </div>
  );
}
