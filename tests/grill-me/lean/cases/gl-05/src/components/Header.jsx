export function Header({ user }) {
  return <header className="card"><h1>Support dashboard</h1><span>{user.name}</span></header>
}
