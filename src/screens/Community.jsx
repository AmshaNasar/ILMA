import { useState } from 'react'
import { COMMUNITY_POSTS } from '../data/community.js'

const TABS = ['For You', 'Conditions', 'Experts']

const tagToneFor = (tag) => {
  const map = { PCOS: 'maroon', Eczema: 'green', Menopause: 'amber', Pregnancy: 'maroon', Verified: 'green' }
  return map[tag] || 'maroon'
}

export default function Community() {
  const [activeTab, setActiveTab] = useState('For You')

  const posts =
    activeTab === 'Experts'
      ? COMMUNITY_POSTS.filter((p) => p.isExpert)
      : COMMUNITY_POSTS

  return (
    <div className="scroll-area fade-in" style={{ paddingBottom: 100 }}>
      <header className="header">
        <div className="header-row">
          <div className="greeting">Community</div>
        </div>
      </header>

      <div className="tab-bar" style={{ margin: '0 16px' }}>
        {TABS.map((t) => (
          <div
            key={t}
            className={'tab' + (activeTab === t ? ' active' : '')}
            onClick={() => setActiveTab(t)}
          >
            {t}
          </div>
        ))}
      </div>

      <div style={{ padding: '0 16px' }}>
        {posts.map((post) => (
          <div key={post.id} className={'post-card' + (post.isExpert ? ' expert' : '')}>
            {post.isExpert && (
              <div style={{ marginBottom: 8 }}>
                <span className="expert-badge">✓ Verified Expert</span>
              </div>
            )}
            <div className="post-header">
              <div className="post-avatar">{post.avatar}</div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-dark)' }}>
                  {post.author}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {post.expertRole ? `${post.expertRole} · ` : ''}
                  {post.timeAgo}
                </div>
              </div>
              <span
                className={`tag tag-${tagToneFor(post.conditionTag)}`}
                style={{ marginLeft: 'auto', fontSize: 10 }}
              >
                {post.conditionTag}
              </span>
            </div>
            <div className="post-text">{post.text}</div>
            <div className="post-actions">
              <button>♡ {post.likes}</button>
              <button>💬 {post.replies} replies</button>
              <button style={{ color: 'var(--pink)' }}>Share</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
