"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Upload, FileCheck2, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import Swal from "sweetalert2";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Button } from "@/components/ui/Button";
import { apiRequest } from "@/lib/api";
import { uploadImageToImgBB } from "@/lib/utils";
import type { Category } from "@/types";

const FILE_TYPES = ["ZIP", "FIG", "PDF", "PSD", "SKETCH", "AI", "EPS", "PPTX", "SVG", "OTF", "TTF", "HTML", "TSX", "BLEND"];

export default function AddProductPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [uploadingAsset, setUploadingAsset] = useState(false);

  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [fullDescription, setFullDescription] = useState("");
  const [thumbnail, setThumbnail] = useState("");
  const [previewImagesText, setPreviewImagesText] = useState("");
  const [price, setPrice] = useState("");
  const [discountPrice, setDiscountPrice] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [fileType, setFileType] = useState("ZIP");
  const [fileSize, setFileSize] = useState("");
  const [software, setSoftware] = useState("");
  const [storageKey, setStorageKey] = useState("");
  const [fileMeta, setFileMeta] = useState<any>(null);

  useEffect(() => {
    apiRequest<{ data: Category[] }>("/api/v1/categories")
      .then((res) => {
        const list = res.data || [];
        setCategories(list);
        if (list.length > 0) setCategory(list[0].slug);
      })
      .catch(() => {});
  }, []);

  const handleThumbUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingThumb(true);
    try {
      const url = await uploadImageToImgBB(file);
      setThumbnail(url);
      toast.success("Thumbnail uploaded!");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setUploadingThumb(false);
    }
  };

  const handleAssetUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      toast.error("File must be under 8 MB for direct upload.");
      return;
    }
    setUploadingAsset(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await apiRequest<{ data: any }>("/api/v1/downloads/upload", {
        method: "POST",
        body: formData,
      });
      setStorageKey(res.data.storageKey);
      setFileType(res.data.fileType);
      setFileSize(res.data.fileSize);
      setFileMeta({
        fileName: res.data.fileName,
        mimeType: res.data.mimeType,
        sizeBytes: res.data.sizeBytes,
        contentBase64: res.data.contentBase64,
      });
      toast.success(`Private asset "${res.data.fileName}" ready!`);
    } catch (err: any) {
      toast.error(err.message || "Could not upload digital asset file.");
    } finally {
      setUploadingAsset(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numPrice = Number(price);
    const numDiscount = discountPrice ? Number(discountPrice) : null;
    if (!numPrice || numPrice <= 0) {
      toast.error("Enter a valid regular price.");
      return;
    }
    if (numDiscount !== null && numDiscount >= numPrice) {
      toast.error("Discount price must be lower than regular price.");
      return;
    }

    const previewImages = previewImagesText
      .split(/\n|,/)
      .map((s) => s.trim())
      .filter((s) => s.startsWith("http"));
    const tags = tagsText
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    setSubmitting(true);
    try {
      await apiRequest("/api/v1/products", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          category,
          shortDescription: shortDescription.trim(),
          fullDescription: fullDescription.trim(),
          thumbnail: thumbnail.trim(),
          previewImages: previewImages.length > 0 ? previewImages : [thumbnail.trim()],
          price: numPrice,
          discountPrice: numDiscount,
          tags,
          fileType,
          fileSize: fileSize.trim() || "10 MB",
          software: software.trim(),
          storageKey: storageKey || undefined,
          fileMeta: fileMeta || undefined,
        }),
      });

      await Swal.fire({
        title: "Submitted for Review!",
        text: "Your product has been saved with Pending status and will go live after Admin approval.",
        icon: "success",
        confirmButtonColor: "#1D4ED8",
      });
      router.push("/dashboard/seller/products");
    } catch (err: any) {
      toast.error(err.message || "Could not submit product.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardShell
      role="seller"
      title="Add New Digital Product"
      subtitle="All new submissions enter Pending status until approved by an Admin."
    >
      <form
        onSubmit={handleSubmit}
        className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-line bg-surface p-6 sm:p-8"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Product Name *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Horizon SaaS UI Kit"
              className="h-11 w-full rounded-xl border border-line-strong bg-canvas px-3.5 text-sm focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Category *</label>
            <select
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-11 w-full rounded-xl border border-line-strong bg-canvas px-3 text-sm focus:border-accent focus:outline-none"
            >
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-ink">Short Description *</label>
          <input
            required
            minLength={10}
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            placeholder="One crisp sentence summarizing the asset..."
            className="h-11 w-full rounded-xl border border-line-strong bg-canvas px-3.5 text-sm focus:border-accent focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-ink">Full Description *</label>
          <textarea
            required
            minLength={20}
            rows={5}
            value={fullDescription}
            onChange={(e) => setFullDescription(e.target.value)}
            placeholder="Explain included files, features, setup notes, and licensing..."
            className="w-full rounded-xl border border-line-strong bg-canvas p-3.5 text-sm focus:border-accent focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Regular Price (USD) *</label>
            <input
              required
              type="number"
              min="1"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="49"
              className="h-11 w-full rounded-xl border border-line-strong bg-canvas px-3.5 text-sm focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">
              Discount Price (optional)
            </label>
            <input
              type="number"
              min="0.5"
              step="0.01"
              value={discountPrice}
              onChange={(e) => setDiscountPrice(e.target.value)}
              placeholder="35"
              className="h-11 w-full rounded-xl border border-line-strong bg-canvas px-3.5 text-sm focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-ink">Thumbnail Image URL *</label>
          <div className="flex gap-2">
            <input
              required
              type="url"
              value={thumbnail}
              onChange={(e) => setThumbnail(e.target.value)}
              placeholder="https://images.unsplash.com/..."
              className="h-11 flex-1 rounded-xl border border-line-strong bg-canvas px-3.5 text-sm focus:border-accent focus:outline-none"
            />
            <label className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3.5 text-xs font-semibold text-ink hover:bg-surface-subtle">
              <Upload size={14} /> {uploadingThumb ? "..." : "ImgBB"}
              <input type="file" accept="image/*" className="hidden" onChange={handleThumbUpload} />
            </label>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-ink">
            Preview Image URLs (one per line or comma-separated)
          </label>
          <textarea
            rows={2}
            value={previewImagesText}
            onChange={(e) => setPreviewImagesText(e.target.value)}
            placeholder="https://..., https://..."
            className="w-full rounded-xl border border-line-strong bg-canvas p-3 text-sm focus:border-accent focus:outline-none"
          />
        </div>

        {/* Private Digital File Upload */}
        <div className="rounded-2xl border border-dashed border-accent/50 bg-accent-soft/40 p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-heading text-sm font-bold text-ink">
                Private Digital Product File
              </h3>
              <p className="mt-0.5 text-xs text-ink-muted">
                Upload ZIP, PDF, FIG, PSD, PPTX, SVG, etc. (max 8 MB). Stored privately behind
                paid license verification.
              </p>
            </div>
            <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 text-xs font-semibold text-white hover:bg-accent">
              <Upload size={14} />
              {uploadingAsset ? "Uploading..." : fileMeta ? "Replace File" : "Choose File"}
              <input type="file" className="hidden" onChange={handleAssetUpload} />
            </label>
          </div>
          {fileMeta && (
            <div className="mt-3 flex items-center gap-2 rounded-lg bg-surface px-3 py-2 text-xs text-success">
              <FileCheck2 size={15} />
              <span>
                <strong>{fileMeta.fileName}</strong> ({fileSize}) · key:{" "}
                <span className="font-mono text-[10px] text-ink-subtle">{storageKey}</span>
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">File Type *</label>
            <select
              value={fileType}
              onChange={(e) => setFileType(e.target.value)}
              className="h-11 w-full rounded-xl border border-line-strong bg-canvas px-3 text-sm focus:border-accent focus:outline-none"
            >
              {FILE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">File Size *</label>
            <input
              required
              value={fileSize}
              onChange={(e) => setFileSize(e.target.value)}
              placeholder="e.g., 24.5 MB"
              className="h-11 w-full rounded-xl border border-line-strong bg-canvas px-3.5 text-sm focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Software</label>
            <input
              value={software}
              onChange={(e) => setSoftware(e.target.value)}
              placeholder="Figma, Next.js..."
              className="h-11 w-full rounded-xl border border-line-strong bg-canvas px-3.5 text-sm focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-ink">
            Tags (comma-separated)
          </label>
          <input
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="saas, dashboard, figma, tailwind, dark-mode"
            className="h-11 w-full rounded-xl border border-line-strong bg-canvas px-3.5 text-sm focus:border-accent focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button type="submit" size="lg" loading={submitting}>
            Submit for Admin Approval
            <ArrowRight size={15} />
          </Button>
        </div>
      </form>
    </DashboardShell>
  );
}
