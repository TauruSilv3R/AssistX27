
interface VideoWidgetProps {
    query: string;
}

export default function VideoWidget({ query }: VideoWidgetProps) {
    // We'll use a simple YouTube search embed or link for now. 
    // In a real app, you'd call a YouTube search API to get the first video ID.
    // For this POC, we'll use the search query to show a "Relevant Video" card.

    return (
        <div className="video-widget" style={{
            margin: '1rem 0',
            padding: '1rem',
            background: 'rgba(255,255,255,0.05)',
            borderRadius: '12px',
            border: '1px solid rgba(255,255,255,0.1)',
            overflow: 'hidden'
        }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '8px', gap: '8px' }}>
                <div style={{ padding: '4px', background: '#ff0000', borderRadius: '4px', color: 'white', fontSize: '10px', fontWeight: 'bold' }}>YouTube</div>
                <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>Suggested Tutorial: {query}</span>
            </div>

            <iframe
                width="100%"
                height="200"
                src={`https://www.youtube.com/embed?listType=search&list=${encodeURIComponent(query)}`}
                title="YouTube Video"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                style={{ borderRadius: '8px' }}
            />
        </div>
    );
}
