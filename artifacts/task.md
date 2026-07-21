# Task List: Device Model Form Enhancement

- `[x]` 1. Create Upload Directory
  - `[x]` Create `uploads/images` directory in the `backend` folder.
- `[x]` 2. Add Upload Endpoint
  - `[x]` Create `backend/app/routers/upload.py` with the file upload endpoint.
  - `[x]` Register the router in `backend/app/main.py`.
  - `[x]` Mount `backend/uploads` as a StaticFiles route in `main.py`.
- `[x]` 3. Refactor Frontend API Client
  - `[x]` Ensure frontend `api.ts` supports `multipart/form-data` requests or just create an upload function.
- `[x]` 4. Update Device Model Form (`Devices.tsx`)
  - `[x]` Add optional spec fields (RAM, ROM, Screen Size, Battery Capacity, Processor, Camera, Color) to the state.
  - `[x]` Replace the text input for image URL with a file input (photo uploader).
  - `[x]` Implement the upload logic on file selection or form submission.
  - `[x]` Update the save logic to include `specs` inside the payload.
- `[x]` 5. Verification
  - `[x]` Ensure backend server starts without errors.
  - `[x]` Ensure the form correctly uploads images and creates a model.
