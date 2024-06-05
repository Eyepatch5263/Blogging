import { Routes,Route, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import UserAuthForm from "./pages/UserAuthForm";
import { Toaster } from 'react-hot-toast'
import {  useAuthContext } from "./context/AuthContext";
import { useEffect } from "react";
import Editor from "./pages/Editor";

const App = () => {
    let {authUser}=useAuthContext()
    useEffect(()=>{
        if(sessionStorage.getItem("user")){
            authUser=JSON.parse(sessionStorage.getItem("user"))
        }
        else{
            authUser=null
        }
    },[authUser])
    // const {userAuth,setUserAuth}=useAuthContext()
    // useEffect(()=>{
    //     if(sessionStorage.getItem("user")){
    //         setUserAuth(JSON.parse(localStorage.getItem("user")))
    //     }else{
    //         setUserAuth(null)
    //     }
    // },[])
    return (
        <>
        
        <Routes>
            <Route path='/editor' element={<Editor/>}/>
        <Route path="/" element={<Navbar />}>
            <Route path="signin" element={authUser?<Navigate to={'/'}/>:<UserAuthForm type="signin" /> } />
            <Route path="signup" element={authUser?<Navigate to={'/'}/>: <UserAuthForm type="signup" /> } />

        </Route>
        </Routes>
        <Toaster/>
        </>
        
    )
}

export default App;