"use client";
import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";

type Resource = {
  id: string;
  title: string;
  type: string;
  status: string;
  url: string;
  workspaceId: string;
};

export default function ResourceViewPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [resource, setResource] = useState<Resource | null>(null);
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const getResource = async () => {
      const response = await fetch(`/api/resources/${id}`);
      if (response.status === 401) {
        router.push("/login");
        return;
      }
      if (!response.ok) {
        setNotFound(true);
        return;
      }
      const data = await response.json();
      setResource(data.getResource);
      setSignedUrl(data.signedUrl);
    };
    getResource();
  }, [id]);

  const handleStatusChange = async (newStatus: string) => {
    const response = await fetch(`/api/resources/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    if (!response.ok) {
      alert("Could not update status");
      return;
    }
    const data = await response.json();
    setResource(data.updateResource);
  };

  if (notFound) return <p>Resource not found</p>;
  if (!resource) return <p>Loading ...</p>;

  return (
    <div>
      <button onClick={() => router.push(`/workspaces/${resource.workspaceId}`)}>
        ← Back
      </button>
      <h1>{resource.title}</h1>
      <p>{resource.type}</p>
      <select
        value={resource.status}
        onChange={(e) => handleStatusChange(e.target.value)}
      >
        <option value="NOT_STARTED">Not Started</option>
        <option value="IN_PROGRESS">In Progress</option>
        <option value="DONE">Done</option>
      </select>

      {resource.type === "PDF" && signedUrl && (
        <>
          <p>
            <a href={signedUrl} target="_blank" rel="noopener noreferrer">
              Open in a new tab
            </a>
          </p>
          <iframe
            src={signedUrl}
            title={resource.title}
            style={{ width: "100%", height: "80vh" }}
          />
        </>
      )}
      {resource.type === "PDF" && !signedUrl && <p>Could not load the PDF.</p>}
      {resource.type !== "PDF" && <p>Viewer for this type comes in the next step.</p>}
    </div>
  );
}