import { useState } from 'react';

const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

// Displays a single task item along with image attachment upload and thumbnail list
function TaskCard({ task, apiBaseUrl, onTaskUpdated }) {
  const [isUploading, setIsUploading] = useState(false);
  const [deletingPublicId, setDeletingPublicId] = useState('');
  const [attachmentError, setAttachmentError] = useState('');

  const formattedDueDate = task.dueDate ? String(task.dueDate).slice(0, 10) : '';
  const attachments = task.attachments || [];

  // Validate selected image on the client and upload it with FormData
  async function handleFileChange(event) {
    const file = event.target.files?.[0];
    // Reset input so choosing the same file again triggers onChange
    event.target.value = '';

    if (!file) {
      return;
    }

    setAttachmentError('');

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setAttachmentError('Only JPEG, PNG, WebP, and GIF images are allowed.');
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setAttachmentError('File is too large. Maximum allowed size is 5 MB.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
      setIsUploading(true);

      const response = await fetch(
        `${apiBaseUrl}/api/tasks/${task._id}/attachments`,
        {
          method: 'POST',
          credentials: 'include',
          body: formData,
        }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to upload image attachment.');
      }

      onTaskUpdated(data);
    } catch (err) {
      setAttachmentError(err.message || 'Failed to upload image attachment.');
    } finally {
      setIsUploading(false);
    }
  }

  // Delete an attachment from Cloudinary and MongoDB
  async function handleDeleteAttachment(publicId) {
    setAttachmentError('');

    try {
      setDeletingPublicId(publicId);

      const response = await fetch(
        `${apiBaseUrl}/api/tasks/${task._id}/attachments/${encodeURIComponent(
          publicId
        )}`,
        {
          method: 'DELETE',
          credentials: 'include',
        }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete attachment.');
      }

      onTaskUpdated(data.task);
    } catch (err) {
      setAttachmentError(err.message || 'Failed to delete attachment.');
    } finally {
      setDeletingPublicId('');
    }
  }

  return (
    <article className="task-card">
      <div className="task-card-header">
        <h3 className="task-title">{task.title}</h3>
        <span className={`priority-badge priority-${task.priority}`}>
          {task.priority}
        </span>
      </div>

      <p className="task-description">{task.description}</p>

      <div className="task-card-footer">
        <span className="task-due-date">Due: {formattedDueDate}</span>
        {task.createdBy?.name && (
          <span className="task-creator">By: {task.createdBy.name}</span>
        )}
      </div>

      <div className="attachment-section">
        <div className="attachment-upload-row">
          <label
            htmlFor={`attachment-input-${task._id}`}
            className="attachment-upload-label"
          >
            {isUploading ? 'Uploading image...' : 'Attach Image (max 5 MB)'}
          </label>
          <input
            id={`attachment-input-${task._id}`}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="attachment-file-input"
            onChange={handleFileChange}
            disabled={isUploading}
          />
        </div>

        {attachmentError && (
          <p className="error-text" role="alert">
            {attachmentError}
          </p>
        )}

        {attachments.length > 0 && (
          <div className="attachment-grid">
            {attachments.map((attachment) => {
              const isDeleting = deletingPublicId === attachment.publicId;
              return (
                <div key={attachment.publicId} className="attachment-item">
                  <img
                    src={attachment.url}
                    alt={attachment.originalName}
                    className="attachment-thumb"
                  />
                  <div className="attachment-meta">
                    <span className="attachment-name" title={attachment.originalName}>
                      {attachment.originalName}
                    </span>
                    <button
                      type="button"
                      className="attachment-delete-btn"
                      onClick={() => handleDeleteAttachment(attachment.publicId)}
                      disabled={isDeleting}
                    >
                      {isDeleting ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </article>
  );
}

export default TaskCard;
