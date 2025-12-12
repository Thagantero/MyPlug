import { useState } from "react";
import { updateProfileSchema, type UpdateProfileInput } from "@/shared/schema";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

export default function SettingsPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  // Initial form state
  const initialForm: UpdateProfileInput = {
    fullName: user?.fullName ?? "",
    phone: user?.phone ?? "",
    town: user?.technicianProfile?.town ?? "",
    district: user?.technicianProfile?.district ?? "",
    bio: user?.technicianProfile?.bio ?? "",
    skills: user?.technicianProfile?.skills ?? [],
    experience: user?.technicianProfile?.experience ?? 0,
  };

  const [form, setForm] = useState(initialForm);
  const [isSaving, setIsSaving] = useState(false);

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function handleSkillChange(
    e: React.ChangeEvent<HTMLInputElement>,
    index: number,
  ) {
    const updatedSkills = [...(form.skills ?? [])];
    updatedSkills[index] = e.target.value;
    setForm({ ...form, skills: updatedSkills });
  }

  function addSkill() {
    setForm({ ...form, skills: [...(form.skills ?? []), ""] });
  }

  function removeSkill(index: number) {
    const updatedSkills = [...(form.skills ?? [])];
    updatedSkills.splice(index, 1);
    setForm({ ...form, skills: updatedSkills });
  }

  function handleCancel() {
    setForm(initialForm);
  }

  async function handleSave() {
    const parsed = updateProfileSchema.safeParse(form);

    if (!parsed.success) {
      toast({
        title: "Invalid input",
        description: parsed.error.errors[0].message,
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch("/api/settings/update-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      if (!res.ok) throw new Error("Failed to save profile");

      toast({ title: "Saved", description: "Profile updated successfully." });
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message || "Something went wrong.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  }

  const isTechnician = user?.role === "technician";

  return (
    <div className="max-w-xl mx-auto p-6 space-y-4">
      <h1 className="text-2xl font-bold mb-4">Settings</h1>

      <input
        name="fullName"
        placeholder="Full Name"
        className="input"
        value={form.fullName}
        onChange={handleChange}
      />
      <input
        name="phone"
        placeholder="Phone"
        className="input"
        value={form.phone}
        onChange={handleChange}
      />
      {isTechnician && (
        <>
          <input
            name="town"
            placeholder="Town"
            className="input"
            value={form.town}
            onChange={handleChange}
          />
          <input
            name="district"
            placeholder="District"
            className="input"
            value={form.district}
            onChange={handleChange}
          />
          <textarea
            name="bio"
            placeholder="Bio"
            className="textarea"
            value={form.bio}
            onChange={handleChange}
          />
          <input
            name="experience"
            type="number"
            placeholder="Experience (years)"
            className="input"
            value={form.experience}
            onChange={handleChange}
          />

          <div className="space-y-2">
            <label className="font-medium">Skills</label>
            {(form.skills ?? []).map((skill, idx) => (
              <div key={idx} className="flex gap-2">
                <input
                  type="text"
                  value={skill}
                  onChange={(e) => handleSkillChange(e, idx)}
                  className="input flex-1"
                />
                <button
                  type="button"
                  onClick={() => removeSkill(idx)}
                  className="btn btn-red"
                >
                  Remove
                </button>
              </div>
            ))}
            <button type="button" onClick={addSkill} className="btn btn-blue">
              Add Skill
            </button>
          </div>
        </>
      )}

      <div className="flex gap-4 mt-4">
        <button
          onClick={handleSave}
          className="px-4 py-2 bg-blue-600 text-white rounded-md"
          disabled={isSaving}
        >
          {isSaving ? "Saving..." : "Save"}
        </button>
        <button
          onClick={handleCancel}
          className="px-4 py-2 bg-gray-300 text-gray-800 rounded-md"
          disabled={isSaving}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
