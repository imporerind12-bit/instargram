import { useEffect, useRef, useState } from 'react'
import { FiBookmark, FiCamera, FiCompass, FiEdit3, FiGrid, FiHeart, FiHome, FiImage, FiMail, FiMenu, FiMessageCircle, FiMoon, FiMoreHorizontal, FiPlusSquare, FiSearch, FiSend, FiSun, FiTrash2, FiX } from 'react-icons/fi'
import './index.css'

const stories = ['나', 'mood_daily', 'travel_log', 'design.zip', 'coffee_time']
const users = [
  ['mood_daily', 'Seoul, Korea'], ['travel_log', 'Jeju Island'], ['design.zip', 'Busan, Korea'],
  ['slow_morning', 'Tokyo, Japan'], ['film_notes', 'Paris, France'], ['weekend_hike', 'Gangwon, Korea'],
]
const posts = Array.from({ length: 30 }, (_, index) => {
  const [user, location] = users[index % users.length]
  return { id: index + 1, user, location, image: `https://picsum.photos/seed/vibe-post-${index + 1}/900/900`, likes: 80 + ((index * 47) % 220) }
})

const readStorage = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback }
}

function App() {
  const [liked, setLiked] = useState(() => readStorage('vibegram-liked', {}))
  const [saved, setSaved] = useState(() => readStorage('vibegram-saved', {}))
  const [comments, setComments] = useState(() => readStorage('vibegram-comments', {}))
  const [commentDrafts, setCommentDrafts] = useState({})
  const [visibleCount, setVisibleCount] = useState(6)
  const [isLoading, setIsLoading] = useState(false)
  const [isDark, setIsDark] = useState(() => localStorage.getItem('vibegram-theme') === 'dark')
  const [view, setView] = useState('feed')
  const [userPosts, setUserPosts] = useState(() => readStorage('vibegram-user-posts', []))
  const [newPostText, setNewPostText] = useState('')
  const [postImage, setPostImage] = useState('')
  const [editingPostId, setEditingPostId] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const loadMoreRef = useRef(null)
  const allPosts = [...userPosts, ...posts]
  const filteredPosts = allPosts.filter((post) => `${post.user} ${post.location} ${post.caption || ''}`.toLowerCase().includes(searchTerm.toLowerCase()))

  useEffect(() => { localStorage.setItem('vibegram-liked', JSON.stringify(liked)) }, [liked])
  useEffect(() => { localStorage.setItem('vibegram-saved', JSON.stringify(saved)) }, [saved])
  useEffect(() => { localStorage.setItem('vibegram-comments', JSON.stringify(comments)) }, [comments])
  useEffect(() => { localStorage.setItem('vibegram-theme', isDark ? 'dark' : 'light') }, [isDark])
  useEffect(() => { localStorage.setItem('vibegram-user-posts', JSON.stringify(userPosts)) }, [userPosts])

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || isLoading || visibleCount >= filteredPosts.length) return
      setIsLoading(true)
      window.setTimeout(() => { setVisibleCount((count) => Math.min(count + 6, filteredPosts.length)); setIsLoading(false) }, 700)
    }, { rootMargin: '500px' })
    if (loadMoreRef.current) observer.observe(loadMoreRef.current)
    return () => observer.disconnect()
  }, [filteredPosts.length, isLoading, searchTerm, visibleCount])

  const toggleLiked = (id) => setLiked((current) => ({ ...current, [id]: !current[id] }))
  const toggleSaved = (id) => setSaved((current) => ({ ...current, [id]: !current[id] }))
  const addComment = (id) => {
    const text = commentDrafts[id]?.trim()
    if (!text) return
    setComments((current) => ({ ...current, [id]: [...(current[id] || []), { id: Date.now(), text }] }))
    setCommentDrafts((current) => ({ ...current, [id]: '' }))
  }

  const handleImageChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setPostImage(reader.result)
    reader.readAsDataURL(file)
  }

  const resetPostForm = () => { setNewPostText(''); setPostImage(''); setEditingPostId(null) }

  const addPost = (event) => {
    event.preventDefault()
    const text = newPostText.trim()
    if (!text) return
    if (editingPostId) {
      setUserPosts((current) => current.map((post) => post.id === editingPostId ? { ...post, caption: text, image: postImage || post.image } : post))
    } else {
      const id = `user-${Date.now()}`
      setUserPosts((current) => [{ id, user: 'vibe_user', location: 'Vibegram', image: postImage || `https://picsum.photos/seed/${id}/900/900`, likes: 0, caption: text }, ...current])
    }
    resetPostForm()
  }

  const startEditing = (post) => { setEditingPostId(post.id); setNewPostText(post.caption || ''); setPostImage(post.image); setView('profile'); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const deletePost = (id) => { if (window.confirm('이 게시물을 삭제할까요?')) { setUserPosts((current) => current.filter((post) => post.id !== id)); setLiked((current) => { const next = { ...current }; delete next[id]; return next }); setSaved((current) => { const next = { ...current }; delete next[id]; return next }) } }

  const renderFeed = () => <>
    <section className="feed">{filteredPosts.slice(0, visibleCount).map((post) => <article className="post" key={post.id}>
      <div className="post-header"><img src="/images/profile.png" alt="" /><div><b>{post.user}</b><small>{post.location}</small></div>{post.user === 'vibe_user' ? <span className="post-owner-actions"><button aria-label="게시물 수정" onClick={() => startEditing(post)}><FiEdit3 /></button><button aria-label="게시물 삭제" onClick={() => deletePost(post.id)}><FiTrash2 /></button></span> : <FiMoreHorizontal className="dots" />}</div>
      <img className="post-image" src={post.image} alt={`${post.user}의 게시물`} />
      <div className="post-actions"><div><button aria-label="좋아요" onClick={() => toggleLiked(post.id)} className={liked[post.id] ? 'liked' : ''}><FiHeart /></button><button aria-label="댓글"><FiMessageCircle /></button><button aria-label="공유"><FiSend /></button></div><button aria-label="저장" onClick={() => toggleSaved(post.id)} className={saved[post.id] ? 'saved' : ''}><FiBookmark /></button></div>
      <b className="likes">{post.likes + (liked[post.id] ? 1 : 0)}명이 좋아합니다</b><p><b>{post.user}</b> {post.caption || <>오늘의 분위기를 기록해요 <FiSun className="caption-icon" /></>}</p>
      <div className="comment-list">{(comments[post.id] || []).map((comment) => <p key={comment.id}><b>vibe_user</b> {comment.text}</p>)}</div>
      <form className="comment-form" onSubmit={(event) => { event.preventDefault(); addComment(post.id) }}><input value={commentDrafts[post.id] || ''} onChange={(event) => setCommentDrafts({ ...commentDrafts, [post.id]: event.target.value })} placeholder="댓글 달기..." aria-label="댓글 입력" /><button type="submit">게시</button></form>
    </article>)}</section>
    <div ref={loadMoreRef} className="feed-status" aria-live="polite">{isLoading ? '로딩 중...' : visibleCount >= filteredPosts.length ? '모든 게시물을 확인했습니다' : ''}</div>
  </>

  const profilePosts = allPosts.filter((post) => post.user === 'vibe_user')
  const likedPosts = allPosts.filter((post) => liked[post.id])
  const savedPosts = allPosts.filter((post) => saved[post.id])
  const renderGrid = (items) => items.length ? <div className="profile-grid">{items.map((post) => <img key={post.id} src={post.image} alt={`${post.user} 게시물`} />)}</div> : <div className="empty-grid">아직 게시물이 없습니다.</div>

  return <div className={`app ${isDark ? 'dark' : ''}`}>
    <header className="mobile-header"><strong><FiCamera /> Vibegram</strong><span><FiHeart /><FiMail /></span></header>
    <aside className="sidebar"><h1><FiCamera /> Vibegram</h1><nav>
      <button className={view === 'feed' ? 'active' : ''} onClick={() => setView('feed')}><FiHome /> <span>홈</span></button><button onClick={() => { setView('feed'); setSearchOpen(true) }}><FiSearch /> <span>검색</span></button><button><FiCompass /> <span>탐색</span></button><button><FiHeart /> <span>알림</span></button><button onClick={() => setView('profile')}><FiPlusSquare /> <span>만들기</span></button>
      <button className={view === 'profile' ? 'active' : ''} onClick={() => setView('profile')}><img src="/images/profile.png" alt="프로필" /><span>프로필</span></button>
    </nav><button className="more" aria-label="더 보기"><FiMenu /> <span>더 보기</span></button><button className="theme-toggle" onClick={() => setIsDark((value) => !value)} aria-label={isDark ? '라이트 모드' : '다크 모드'}>{isDark ? <FiSun /> : <FiMoon />}<span>{isDark ? '라이트 모드' : '다크 모드'}</span></button></aside>
    <main>{view === 'feed' ? <>{searchOpen && <div className="search-bar"><FiSearch /><input autoFocus value={searchTerm} onChange={(event) => { setSearchTerm(event.target.value); setVisibleCount(6) }} placeholder="사용자, 위치, 게시글 검색" /><button aria-label="검색 닫기" onClick={() => { setSearchOpen(false); setSearchTerm(''); setVisibleCount(6) }}><FiX /></button></div>}<section className="stories">{stories.map((story, index) => <div className="story" key={story}>
      <div className={`story-ring ${index === 0 ? 'mine' : ''}`}><img src={index === 0 ? '/images/profile.png' : `https://picsum.photos/seed/story${index}/100/100`} alt="" /></div><span>{story}</span>
    </div>)}</section>{renderFeed()}</> : <section className="profile-page">
      <div className="profile-hero"><img src="/images/profile.png" alt="내 프로필" /><div><h2>vibe_user</h2><p>Vibe User</p><div className="profile-stats"><b>{profilePosts.length}<span>게시물</span></b><b>{likedPosts.length}<span>좋아요</span></b><b>{savedPosts.length}<span>저장됨</span></b></div></div><button className="edit-profile"><FiEdit3 /> 프로필 편집</button></div>
      <form className="new-post-form" onSubmit={addPost}><label htmlFor="new-post"><FiPlusSquare /> {editingPostId ? '게시물 수정' : '새 게시물'}</label><input id="new-post" value={newPostText} onChange={(event) => setNewPostText(event.target.value)} placeholder="오늘의 분위기를 기록해 보세요" /><label className="image-upload" htmlFor="post-image"><FiImage /> 이미지</label><input id="post-image" type="file" accept="image/*" onChange={handleImageChange} />{editingPostId && <button type="button" className="cancel-edit" onClick={resetPostForm}><FiX /></button>}<button type="submit">{editingPostId ? '수정' : '게시'}</button></form>
      <div className="profile-tabs"><button className="selected"><FiGrid /> 내 게시물</button><button><FiHeart /> 좋아요</button><button><FiBookmark /> 저장됨</button></div>
      <div className="profile-sections"><section><h3><FiGrid /> 내가 쓴 글</h3>{profilePosts.length ? <div className="profile-grid">{profilePosts.map((post) => <div className="profile-tile" key={post.id}><img src={post.image} alt={`${post.user} 게시물`} /><span><button onClick={() => startEditing(post)} aria-label="게시물 수정"><FiEdit3 /></button><button onClick={() => deletePost(post.id)} aria-label="게시물 삭제"><FiTrash2 /></button></span></div>)}</div> : <div className="empty-grid">아직 게시물이 없습니다.</div>}</section><section><h3><FiHeart /> 좋아요한 글</h3>{renderGrid(likedPosts)}</section><section><h3><FiBookmark /> 저장한 글</h3>{renderGrid(savedPosts)}</section></div>
    </section>}</main>
    <aside className="right-panel"><div className="profile-row"><img src="/images/profile.png" alt="" /><div><b>vibe_user</b><small>Vibe User</small></div><a>전환</a></div><div className="recommend-title"><b>회원님을 위한 추천</b><small>모두 보기</small></div>
      {['photo_life', 'daily_vibes', 'hello_world'].map((name, i) => <div className="recommend" key={name}><img src={`https://picsum.photos/seed/user${i}/80/80`} alt="" /><b>{name}<small>회원님을 위한 추천</small></b><a>팔로우</a></div>)}
    </aside>
  </div>
}

export default App
