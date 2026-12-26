import React from 'react'

const TrashPage = () => {

  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirmAction, setConfirmAction] = useState(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const loadTrash = async () => {
    try {
      const data = await fetchTrash();
      setPhotos(data.media || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTrash();
  }, []);

  const handleEmptyTrash = () => {
    if (photos.length === 0) {
      return;
    }

    setConfirmAction({ type: "empty" });
  };

  const handleRestore = async (id) => {
    try {
      await updateMediaTrash(id, true);
      setPhotos((prev) => prev.filter((p) => p._id !== id));
    } catch (error) {
      console.error(error);
    }
  };

  const handleDeletePermanent = (id) => {
    setConfirmAction({ type: "delete", id });
  };

  const handleConfirm = async () => {
    if (!confirmAction) {
      return;
    }

    setConfirmLoading(true);

    try {
      if (confirmAction.type === "empty") {
        await emptyTrash();
        setPhotos([]);
      } else if (confirmAction.type === "delete") {
        await deleteMediaPermanent(confirmAction.id);
        setPhotos((prev) => prev.filter((p) => p._id !== confirmAction.id));
      }

      setConfirmAction(null);
    } catch (error) {
      console.error(error);
    } finally {
      setConfirmLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-medium text-slate-900 tracking-tight flex items-center gap-2">
          <Trash2Icon className="size-6 text-cyan-500" />
          Trash
          {photos.length > 0 && (
            <span className="text-sm font-semibold text-slate-400 bg-slate-100 px-2.5 py-0.5 rounded-full">
              {photos.length}
            </span>
          )}
        </h2>

        <p className="text-xs text-slate-500 mt-0.5">
          Items in trash can be restored or permanently removed
        </p>

        {photos.length > 0 && (
          <button
            onClick={handleEmptyTrash}
            className="flex items-center px-4 py-2 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-medium rounded-full transition cursor-pointer"
          >
            <MopIcon className="size-4 mr-2" />
            <span>Clear Trash</span>
          </button>
        )}
      </div>


    </div>
  )
}

export default TrashPage