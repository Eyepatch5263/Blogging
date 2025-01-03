import React, { useContext } from 'react'
import AnimationWrapper from '../common/PageAnimation'
import { RxCross2 } from "react-icons/rx";
import { EditorContext } from '../pages/Editor';
import Tags from './Tags';
import toast from 'react-hot-toast';
import axios from 'axios';
import { useNavigate, useParams } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
function PublishForm() {
    const characterLimit=200
    const tagLimit=10
    let navigate=useNavigate()
    const {blog_id}=useParams()
    const { blog, setEditor, blog: { banner, title, tags, des,content },setBlog } = useContext(EditorContext)
    console.log(blog)
    const {authUser:{token}}=useContext(AuthContext)
    const handleCloseEvent = () => {
        setEditor("editor")
    }
    const handleBlogTitleChange=(e)=>{
        let input=e.target
        setBlog({...blog,title:input.value})
    }
    const handleBlogDescChange=(e)=>{
        let input=e.target
        setBlog({...blog,des:input.value})
    }

    const handleTitleKeyDown=(e)=>{
        if(e.keyCode==13){
            e.preventDefault()
        }
    }
    const handleKeyDown=(e)=>{
        if(e.keyCode==13 || e.keyCode==188){
            e.preventDefault()
            let tag=e.target.value
            if(tags.length<tagLimit){
                if(!tags.includes(tag) && tag.length){
                    setBlog({...blog,tags:[...tags,tag]})
                }
                
            }
            else{
                toast.error(`You can add max ${tagLimit} Tags`)
            }
            e.target.value=""
        }
    }

    const PublishBlogButton=(e)=>{
        if(e.target.className.includes("disable")){
            return
        }
        if(!title.length){
            return toast.error(" Blog Title is required")
        }
        if(!des.length || des.length>characterLimit){
            return toast.error(` Blog Description is required within ${characterLimit} characters to publish`)
        }
        if(!tags.length){
            return toast.error("Enter at least one blog tag")
        }
        let loadingToast=toast.loading("Publishing")
        e.target.classList.add('disable')
        axios.post(import.meta.env.VITE_SERVER_DOMAIN+'/create-blog',{
            title:title,
            des:des,
            tags:tags,
            id:blog_id,
            banner:banner,
            content:content,
            draft:false,
        },{
            headers:{
                "Authorization":`Bearer ${token}`
            }
        })
        .then(()=>{
            e.target.classList.remove("disabled")
            toast.dismiss(loadingToast)
            toast.success("Published")
            setTimeout(()=>{
                navigate("/dashboard/blogs")
            },500)
        })
        .catch(({response})=>{
            e.target.classList.remove("disabled")
            toast.dismiss(loadingToast)
            return toast.error(response.data.error)
        })

    }
    return (
        <AnimationWrapper

        >
            <section className='w-screen min-h-screen grid items-center lg:grid-cols-2 py-16 lg:gap-5'>
                <button onClick={handleCloseEvent} className='w-12 text-dark-grey h-12 absolute right-[5vw] z-10 top-[3.8%] lg:top-[3.8%]'>
                    <RxCross2 className='w-10 h-10' />
                </button>
                <div className='max-w-[500px] center'>
                    <p className='text-dark-grey text-3xl'>Preview</p>
                    <div className='w-full aspect-video rounded-lg overflow-hidden bg-dark-grey mt-4'>
                        <img src={banner} alt="" className='w-full' />
                    </div>
                    <h1 className='text-4xl font-medium mt-2 leading-tight line-clamp-2'>{title}</h1>
                    <p className='line-clamp-2 text-xl leading-7 mt-4'>{des}</p>
                </div>
                <div className='border-dark-grey lg:border-1 lg:pl-8'>
                    <p className='text-dark-grey  mb-2 mt-9'>Blog Title</p>
                    <input onChange={handleBlogTitleChange} type='text' placeholder='Blog Title'  defaultValue={title} className='input-box pl-4 
                    '/>
                    <p className='text-dark-grey  mb-2 mt-9'>Short Description about your blog</p>
                    <textarea 
                    maxLength={characterLimit}
                    onChange={handleBlogDescChange}
                    onKeyDown={handleTitleKeyDown}
                    defaultValue={des}
                    className='h-40 resize-none leading-7 input-box pl-4'
                    />
                    <p className='text-dark-grey mt-1 text-sm  text-right'>{characterLimit-des?.length} Characters left</p>
                    <p className='text-dark-grey mb-4 mt-4'>Topics- ( Helps in searching and ranking of your blog post )</p>
                    <div className='relative input-box pl-2 py-2 pb-4'>
                        <input onKeyDown={handleKeyDown} type='text' placeholder='topic' className='sticky text-black input-box bg-grey top-0 left-0 pl-4 mb-4 rounded-lg focus:bg-grey'/>
                        {
                            tags.map((tag,index)=>{
                                return <Tags key={index} tagIndex={index} tag={tag} />
                            })
                        }
                    </div>
                    <p className='text-dark-grey mt-1 text-sm  text-right'>{tagLimit-tags.length} Tags left</p>
                    <button onClick={PublishBlogButton} className='btn-light'>Publish</button>
                </div>
            </section>
        </AnimationWrapper>
    )
}

export default PublishForm
