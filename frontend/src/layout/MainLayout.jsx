import React, { useEffect, useState } from "react";
import { Outlet, Link, useLocation } from "react-router-dom";
import { Layout, Menu, Drawer, Button } from "antd";
import {
  UserAddOutlined,
  UnorderedListOutlined,
  MenuOutlined,
} from "@ant-design/icons";

const { Header, Content, Footer } = Layout;

export default function MainLayout() {
  const location = useLocation();
  const [isMobile, setIsMobile] = useState(false);
  const [drawerVisible, setDrawerVisible] = useState(false);

  useEffect(() => {
    function handleResize() {
      setIsMobile(window.innerWidth < 768);
    }
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const currentKey =
    location.pathname.startsWith("/listar") ||
    location.pathname.startsWith("/visualizar") ||
    location.pathname.startsWith("/editar")
      ? "/listar"
      : "/cadastrar";

  const menuItems = [
    {
      key: "/cadastrar",
      icon: <UserAddOutlined />,
      label: <Link to="/cadastrar">Cadastrar</Link>,
    },
    {
      key: "/listar",
      icon: <UnorderedListOutlined />,
      label: <Link to="/listar">Listar</Link>,
    },
  ];

  return (
    <Layout style={{ minHeight: "100vh", background: "#F6F4EF" }}>
      <Header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 1000,
          width: "100%",
          background: "#12343B",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          paddingInline: 16,
        }}
      >
        <div style={{ color: "#fff", fontSize: "1.2rem", fontWeight: 600 }}>
          Submissões científicas
        </div>
        {!isMobile && (
          <Menu
            mode="horizontal"
            selectedKeys={[currentKey]}
            items={menuItems}
            style={{
              background: "transparent",
              borderBottom: "none",
              flex: 1,
              justifyContent: "flex-end",
            }}
            theme="dark"
          />
        )}
        {isMobile && (
          <Button
            type="text"
            icon={<MenuOutlined style={{ fontSize: 22, color: "#fff" }} />}
            onClick={() => setDrawerVisible(true)}
          />
        )}
      </Header>
      <Drawer
        title="Menu"
        placement="right"
        onClose={() => setDrawerVisible(false)}
        open={drawerVisible}
        bodyStyle={{ padding: 0 }}
      >
        <Menu
          mode="inline"
          selectedKeys={[currentKey]}
          items={menuItems}
          onClick={() => setDrawerVisible(false)}
        />
      </Drawer>
      <Content
        style={{
          margin: "24px",
          padding: "24px",
          background: "#fff",
          borderRadius: 8,
          boxShadow: "0 1px 4px rgba(18,52,59,0.08)",
        }}
      >
        <Outlet />
      </Content>
      <Footer style={{ textAlign: "center", background: "#F6F4EF" }}>
        PeerSys
      </Footer>
    </Layout>
  );
}
