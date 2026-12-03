import { redirect } from "next/navigation";
import UserForm from "@/components/UserForm";
import { getSession } from "@/lib/auth";
import { formatTaipei } from "@/lib/dates";
import { listUsers } from "@/lib/users";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "admin") redirect("/quotations");
  const users = listUsers();

  return (
    <>
      <div className="page-head">
        <div>
          <h1>帳號</h1>
          <p>新帳號是業務。業務可以新增與查詢報價，不能改已存紀錄。</p>
        </div>
      </div>
      <UserForm />
      <div className="table-wrap" style={{ marginTop: 16 }}>
        <table className="data">
          <thead>
            <tr>
              <th>帳號</th>
              <th>姓名</th>
              <th>角色</th>
              <th>電話</th>
              <th>手機</th>
              <th>建立時間</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>{user.username}</td>
                <td>{user.displayName}</td>
                <td>{user.role === "admin" ? "管理員" : "業務"}</td>
                <td>{user.phone}</td>
                <td>{user.mobile}</td>
                <td>{formatTaipei(user.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
