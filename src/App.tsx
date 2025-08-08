import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import Layout from "@/components/Layout";
import Login from "@/pages/Login";
import Home from "@/pages/Home";
import ConfigManagement from "@/pages/ConfigManagement";
import TemplateManagement from "@/pages/TemplateManagement";
import MessageHistory from "@/pages/MessageHistory";
import UserManagement from "@/pages/UserManagement";
import PersonalSettings from "@/pages/PersonalSettings";
import RegexTester from "@/pages/RegexTester";
import 'antd/dist/reset.css';
import './index.css';

export default function App() {
  return (
    <ConfigProvider locale={zhCN}>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="config" element={<ConfigManagement />} />
            <Route path="template" element={<TemplateManagement />} />
            <Route path="history" element={<MessageHistory />} />
            <Route path="users" element={<UserManagement />} />
            <Route path="settings" element={<PersonalSettings />} />
            <Route path="regex" element={<RegexTester />} />
          </Route>
        </Routes>
      </Router>
    </ConfigProvider>
  );
}
