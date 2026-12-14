import { useEffect, useState } from "react";
import { BriefcaseBusiness, CheckCircle2, ImagePlus, Save, UserRound } from "lucide-react";
import { supabase } from "../lib/supabase.js";
import { useAuth } from "../context/AuthContext.jsx";

const roles = ["Software Developer", "Frontend Developer", "Backend Developer", "Web Developer", "Java Developer", "Python Developer", "Data Analyst", "Data Scientist", "Cybersecurity Analyst", "Product Manager", "UX/UI Designer", "DevOps Engineer"];

export default function SettingsPage() {
  const { user } = useAuth();
  const [name, setName] = useState(user?.user_metadata?.full_name || "");
  const [jobRole, setJobRole] = useState("");
  const [experience, setExperience] = useState("");
  const [profilePath, setProfilePath] = useState("");
  const [profileUrl, setProfileUrl] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [localPreview, setLocalPreview] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!imageFile) {
      setLocalPreview("");
      return undefined;
    }
    const url = URL.createObjectURL(imageFile);
    setLocalPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      const { data, error: profileError } = await supabase.from("profiles")
        .select("full_name, preferred_job_role, experience_level, profile_picture")
        .eq("id", user.id).single();
      if (!active) return;
      if (profileError) setError(profileError.message);
      else {
        setName(data.full_name || "");
        setJobRole(data.preferred_job_role || "");
        setExperience(data.experience_level || "");
        setProfilePath(data.profile_picture || "");
        if (data.profile_picture) {
          const { data: signed, error: signedError } = await supabase.storage
            .from("profile-images").createSignedUrl(data.profile_picture, 3600);
          if (!active) return;
          if (signedError) setError(signedError.message);
          else setProfileUrl(signed.signedUrl);
        }
      }
      if (active) setLoading(false);
    }
    loadProfile();
    return () => { active = false; };
  }, [user.id]);

  async function saveProfile(event) {
    event.preventDefault();
    setBusy(true);
    setSaved(false);
    setError("");
    let newProfilePath = null;
    try {
      if (imageFile) {
        const validType = ["image/jpeg", "image/png", "image/webp"].includes(imageFile.type);
        if (!validType || imageFile.size > 2 * 1024 * 1024) {
          throw new Error("Choose a JPEG, PNG, or WebP profile image under 2 MB.");
        }
        const extension = imageFile.type === "image/jpeg" ? "jpg" : imageFile.type.split("/")[1];
        newProfilePath = `${user.id}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage.from("profile-images").upload(newProfilePath, imageFile, {
          contentType: imageFile.type,
          upsert: false,
        });
        if (uploadError) throw uploadError;
      }
      const { error: profileError } = await supabase.from("profiles").update({
        full_name: name.trim(),
        preferred_job_role: jobRole || null,
        experience_level: experience || null,
        ...(newProfilePath ? { profile_picture: newProfilePath } : {}),
      }).eq("id", user.id);
      if (profileError) {
        if (newProfilePath) {
          const { error: cleanupError } = await supabase.storage.from("profile-images").remove([newProfilePath]);
          if (cleanupError) throw new Error(`${profileError.message} The uploaded image could not be removed: ${cleanupError.message}`);
        }
        throw profileError;
      }
      const { error: metadataError } = await supabase.auth.updateUser({ data: { full_name: name.trim() } });
      if (metadataError) throw new Error(`Your profile was saved, but the account display name was not updated: ${metadataError.message}`);
      if (newProfilePath) {
        if (profilePath) {
          const { error: removeError } = await supabase.storage.from("profile-images").remove([profilePath]);
          if (removeError) setError(`Profile saved, but the previous image could not be removed: ${removeError.message}`);
        }
        const { data: signed, error: signedError } = await supabase.storage
          .from("profile-images").createSignedUrl(newProfilePath, 3600);
        if (signedError) setError(`Profile saved, but the new image preview could not be loaded: ${signedError.message}`);
        else setProfileUrl(signed.signedUrl);
        setProfilePath(newProfilePath);
        setImageFile(null);
      }
      setSaved(true);
    } catch (saveError) {
      setError(saveError.message || "Could not save your profile.");
    } finally {
      setBusy(false);
    }
  }

  const previewUrl = localPreview || profileUrl;

  return <div className="settings-page"><span className="eyebrow">YOUR ACCOUNT</span><h1 className="page-title">Profile settings</h1><p className="page-subtitle">Manage the details associated with your InterviewIQ account.</p>{error && <div role="alert" className="alert">{error}</div>}<form className="card settings-card" onSubmit={saveProfile}>
    <div className="settings-heading"><span className="settings-icon"><UserRound size={18} /></span><div><h2>Personal information</h2><p>Your details help personalize your workspace.</p></div></div>
    <label className="form-field">Profile picture<div className="profile-image-field">{previewUrl ? <img src={previewUrl} alt="Profile preview" /> : <span className="profile-image-placeholder"><ImagePlus size={20} /></span>}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setImageFile(event.target.files?.[0] || null)} disabled={loading} /><small>JPEG, PNG, or WebP · 2 MB max · private to your account</small></div></label>
    <label className="form-field">Full name<input value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" maxLength={100} disabled={loading} required /></label>
    <label className="form-field">Preferred job role<select value={jobRole} onChange={(event) => setJobRole(event.target.value)} disabled={loading}><option value="">Select a role</option>{roles.map((role) => <option key={role}>{role}</option>)}</select></label>
    <label className="form-field">Experience level<select value={experience} onChange={(event) => setExperience(event.target.value)} disabled={loading}><option value="">Select your level</option>{["Beginner", "Intermediate", "Advanced"].map((item) => <option key={item}>{item}</option>)}</select></label>
    <label className="form-field">Email address<input value={user.email || ""} readOnly /><small>Your sign-in email is managed by your authentication provider.</small></label>
    <div className="settings-actions">{saved && <span className="saved-message"><CheckCircle2 size={15} /> Changes saved</span>}<button type="submit" className="primary-btn" disabled={busy || loading}><BriefcaseBusiness size={15} /> {busy ? "Saving…" : "Save changes"} <Save size={15} /></button></div>
  </form></div>;
}
