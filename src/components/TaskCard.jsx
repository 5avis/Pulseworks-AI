import { useState } from 'react';

const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

// Displays a task item with AI auto-summary and image attachment upload/delete
function TaskCard({ task, apiBaseUrl, onTaskUpdated }) {
  const [isUploading, setIsUploading] = useState(false);
  const [deletingPublicId, setDeletingPublicId] = useState('');
  const [attachmentError, setAttachmentError] = useState('');

  const [summary, setSummary] = useState(task.aiSummary?.text || '');
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [aiError, setAiError] = useState('');

  const formattedDueDate = task.dueDate ? String(task.dueDate).slice(0, 10) : '';
  const attachments = task.attachments || [];

  // Call the backend AI proxy to generate or regenerate a plain-text summary
  async function handleSummarize(refresh = false) {
    setAiError('');

    try {
      setIsSummarizing(true);

      const url = refresh
        ? `${apiBaseUrl}/api/ai/summarize-task/${task._id}?refresh=true`
        : `${apiBaseUrl}/api/ai/summarize-task/${task._id}`;

      const response = await fetch(url, {
        method: 'POST',
        credentials: 'include',
      });

      if (response.status === 429) {
        throw new Error('Too many requests, try again later');
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Could not generate AI summary.');
      }

      setSummary(data.summary);
      setIsSummaryOpen(true);
      onTaskUpdated({
        ...task,
        aiSummary: {
          text: data.summary,
          generatedAt: data.generatedAt,
        },
      });
    } catch (err) {
      setAiError(err.message || 'Could not generate AI summary.');
    } finally {
      setIsSummarizing(false);
    }
  }

  // Validate selected image on the client and upload it with FormData
  async function handleFileChange(event) {
    const file = event.target.files?.[0];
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

      {/* AI Auto-Summarizer controls and collapsible plain-text box */}
      <div className="ai-section">
        {!summary ? (
          <button
            type="button"
            className="ai-button"
            onClick={() => handleSummarize(false)}
            disabled={isSummarizing}
          >
            {isSummarizing ? 'Summarizing...' : 'Summarize with AI'}
          </button>
        ) : (
          <button
            type="button"
            className="ai-button"
            onClick={() => setIsSummaryOpen(!isSummaryOpen)}
            disabled={isSummarizing}
          >
            {isSummaryOpen ? 'Hide AI Summary' : 'Show AI Summary'}
          </button>
        )}

        {aiError && (
          <p className="error-text" role="alert">
            {aiError}
          </p>
        )}

        {summary && isSummaryOpen && (
          <div className="ai-summary-box">
            <div className="ai-summary-header">
              <span className="ai-summary-label">AI Summary</span>
              <button
                type="button"
                className="ai-regenerate-btn"
                onClick={() => handleSummarize(true)}
                disabled={isSummarizing}
              >
                {isSummarizing ? 'Regenerating...' : 'Regenerate'}
              </button>
            </div>
            <p className="ai-summary-text">{summary}</p>
          </div>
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
