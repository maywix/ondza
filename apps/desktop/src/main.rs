#![windows_subsystem = "windows"]
use std::{cell::Cell, fs};
use tao::{
    event::{Event, WindowEvent},
    event_loop::{ControlFlow, EventLoop},
    window::WindowBuilder,
};
use url::Url;
use wry::{WebContext, WebViewBuilder};

fn origin(input: &str) -> Option<String> {
    let url = Url::parse(input).ok()?;
    if url.scheme() != "https"
        || !url.username().is_empty()
        || url.password().is_some()
        || url.path() != "/"
        || url.query().is_some()
        || url.fragment().is_some()
    {
        return None;
    }
    Some(url.origin().ascii_serialization())
}

fn main() -> wry::Result<()> {
    let dir = dirs::data_local_dir()
        .expect("Dossier utilisateur")
        .join("Ondza");
    fs::create_dir_all(&dir).expect("Stockage Ondza");
    let path = dir.join("server");
    let saved = fs::read_to_string(&path)
        .ok()
        .and_then(|s| origin(&s))
        .unwrap_or_default();
    let page = include_str!("connect.html")
        .replace("LOGO", include_str!("../../../assets/icon.svg"))
        .replace("SERVER", &saved);
    let events = EventLoop::new();
    let window = WindowBuilder::new()
        .with_title("Ondza")
        .with_inner_size(tao::dpi::LogicalSize::new(1150., 780.))
        .build(&events)
        .unwrap();
    let first = Cell::new(true);
    let mut context = WebContext::new(Some(dir.join("webview")));
    let view = WebViewBuilder::new_with_web_context(&mut context)
        .with_html(page)
        .with_navigation_handler(move |s| {
            if s == "about:blank" || s.starts_with("data:text/html") {
                return first.get();
            }
            if first.get() {
                let Some(server) = origin(&s) else {
                    return false;
                };
                let _ = fs::write(&path, server);
                first.set(false);
            }
            s.starts_with("https://")
        })
        .build(&window)?;
    events.run(move |event, _, flow| {
        let _keep_alive = &view;
        *flow = ControlFlow::Wait;
        if let Event::WindowEvent {
            event: WindowEvent::CloseRequested,
            ..
        } = event
        {
            *flow = ControlFlow::Exit;
        }
    });
}
