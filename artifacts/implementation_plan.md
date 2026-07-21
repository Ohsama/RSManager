# Model Creation Form Enhancements

This plan outlines the steps to add a photo uploader and additional specification fields to the Device Model creation form in the "Fiche Technique" page.

## User Review Required
> [!IMPORTANT]  
> Please review the specification fields below and let me know if you want any others included.
> Also, uploaded photos will be saved locally in the application's `backend/uploads` directory.

## Open Questions
- Are there any other specific fields you want besides RAM, ROM, Screen Size, and Battery Capacity? (e.g., Processor, Camera, Color options?)
- Are you okay with the images being stored in a local folder (`backend/uploads/images`), meaning they will be saved on the PC where the backend is running?

## Proposed Changes

### Backend API Updates
- **[NEW] `backend/uploads/images` directory**: Create this folder to store uploaded images.
- **[MODIFY] `backend/app/main.py`**: Mount the `/uploads` directory so the frontend can display the saved images.
- **[NEW] `backend/app/routers/upload.py`**: Create a new endpoint `POST /api/v1/upload/image` that accepts a file upload, saves it to the local folder, and returns the image URL (`/uploads/images/...`).
- **[MODIFY] `backend/app/main.py`**: Register the new upload router.

### Frontend Updates
- **[MODIFY] `frontend/src/pages/Devices.tsx`**:
  - Replace the "Picture URL" text input with a drag-and-drop/click Photo Uploader component. When a file is selected, it will automatically upload to the new backend endpoint and store the returned URL in the form state.
  - Add optional input fields for RAM, ROM, Screen Size, and Battery Capacity.
  - Store these new fields inside the `specs` object before submitting the form.

## Verification Plan
### Manual Verification
- Go to "Fiche Technique".
- Click "Add Model" under a brand.
- Upload an image from the local computer and verify it appears as a preview.
- Fill out the new spec fields and save.
- Verify the new model is saved correctly and the image/specs load when viewing it.
